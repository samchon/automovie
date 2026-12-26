import type {
  AutoMovieCompilerSide,
  AutoMovieResolvedNumbers,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingAnswer,
  IAutoMovieStagingRelation,
} from "@automovie/interface";

import type { IMeasureOpen } from "../motion-measuring/IMeasureOpen";
import type { ITrack } from "../motion-measuring/ITrack";
import type { ITrackEnd } from "../motion-measuring/ITrackEnd";
import { boundNumber } from "../motion-measuring/boundNumber";
import { findRelation } from "../motion-measuring/findRelation";
import { prepareTrack } from "../motion-measuring/prepareTrack";
import { resolveDirection } from "../motion-measuring/resolveDirection";
import type { IAskedMeasure } from "./IAskedMeasure";
import type { IReportBasis } from "./IReportBasis";
import { askMeasures } from "./askMeasures";
import { askedTime } from "./askedTime";
import { momentSide } from "./momentSide";
import { statementBodies } from "./statementBodies";
import { untestedAnswer } from "./untestedAnswer";
import { walkDirections } from "./walkDirections";

/**
 * Tell how a relation was kept: each direction that it does not leave open, whether both
 * frames had met when it began, and with which speeds they met and parted.
 *
 * A difference that is stated to run out inside of the interval is no miss of a direction,
 * so the directions are asked between both of these times. Without such a time the frames
 * must have met at the begin, which is read from the left.
 *
 * One that never began has the distance that was there where the solve came nearest.
 */
export function answerRelation(
  { context, held }: IReportBasis,
  number: number,
): readonly IAutoMovieStagingAnswer[] {
  const resolved: IAutoMovieResolvedStatement = context.staging.statements[number]!;
  const statement = resolved.statement as AutoMovieResolvedNumbers<IAutoMovieStagingRelation>;
  const { motion } = context;
  const time = askedTime(context, resolved);
  const near: number | undefined = held.find(
    (one) => one.statement === number,
  )?.second;
  if (typeof time === "string" && near === undefined)
    return [untestedAnswer(motion.interval, null, time)];

  const begin: number = typeof time === "string" ? near! : time.interval.start;
  const during: IAutoMovieMotionInterval = typeof time === "string"
    ? { start: begin, end: begin }
    : time.interval;
  const directions = walkDirections(
    context,
    resolved,
    statement.hold,
    statement.tolerance,
    begin,
  );
  const side = momentSide(motion, statementBodies(resolved), begin);
  const meet = (): readonly IAutoMovieStagingAnswer[] => {
    const places: readonly (IAskedMeasure | string)[] = directions.filter((
      { direction },
    ) => !direction.startsWith("turn")).map(
      ({ asked }) => asked,
    );
    const missing: string | undefined = places.find(
      (asked) => typeof asked === "string",
    );
    if (missing !== undefined)
      return [untestedAnswer({ start: begin, end: begin }, "meet", missing)];
    if (places.length === 0) return [];
    const at: IAutoMovieMotionInterval = { start: begin, end: begin };
    const measures: readonly IAskedMeasure[] = places as readonly IAskedMeasure[];
    const pair: ITrack | null = places.length > 1 ? together(at) : null;
    return askMeasures(
      context,
      "meet",
      pair ? measures.map((one: IAskedMeasure): IAskedMeasure => onTrack(one, pair)) : measures,
      at,
      side,
    );
  };
  if (typeof time === "string" || !findRelation(context, number))
    return [
      ...meet(),
      ...directions.map(({ direction }) => untestedAnswer(during, direction, "The relation did not begin.")),
    ];

  const { whole } = time;
  const [over, out]: readonly [number, number] = [
    statement.begin?.over ?? 0,
    statement.end?.over ?? 0,
  ];
  const start: number = Math.max(during.start, whole.start + over);
  const end: number = Math.min(during.end, whole.end - out);
  const answers: IAutoMovieStagingAnswer[] = [];
  if (over === 0 && whole.start === begin) answers.push(...meet());
  if (statement.begin?.speed !== undefined && whole.start === begin) {
    const { speed, speedTolerance } = statement.begin;
    answers.push(...askSpeed(begin, side, -speed, speedTolerance));
  }
  const interval: IAutoMovieMotionInterval = { start, end };
  const pair: ITrack | null = start <= end && directions.length > 1 && directions.filter(
    ({ asked }): boolean => typeof asked !== "string",
  ).length > 1 ? together(interval) : null;
  for (const { direction, asked } of directions) {
    if (typeof asked === "string")
      answers.push(untestedAnswer(during, direction, asked));
    else if (start > end)
      answers.push(untestedAnswer(during, direction, "time in which no difference runs out"));
    else answers.push(...askMeasures(
      context,
      direction,
      [pair ? onTrack(asked, pair) : asked],
      interval,
      start < end ? "right" : "left",
    ));
  }
  // Nothing states how exact a load has to be.
  if (statement.load !== undefined)
    answers.push(untestedAnswer(during, "normal", "tolerance of the load"));
  // Both part behind the end, so there the motion has to go on.
  if (statement.end?.speed !== undefined && whole.end === during.end) {
    const { speed, speedTolerance } = statement.end;
    answers.push(
      ...(during.end < motion.interval.end
        ? askSpeed(during.end, "right", speed, speedTolerance)
        : [untestedAnswer({ start: during.end, end: during.end }, "speed", "motion behind the end of the relation")]),
    );
  }
  return answers;

  /** Every direction reads the same ordered frames. Surface contacts have their own readers. */
  function together(interval: IAutoMovieMotionInterval): ITrack | null {
    return statement.meet === "surfaces"
      ? null
      : shareSamples(prepareTrack(context, resolved.frames[0]!, resolved.frames[1]!, interval));
  }

  /** Ask how fast the distance along the normal grows at one second. */
  function askSpeed(
    second: number,
    from: AutoMovieCompilerSide,
    value: number,
    tolerance: number | undefined,
  ): readonly IAutoMovieStagingAnswer[] {
    const bound = boundNumber(value);
    const reader = {
      type: "rate",
      of: resolveDirection(resolved, "y")!,
    } as const;
    return askMeasures(context, "speed", [{ reader, bounds: { least: bound, most: bound }, tolerance: tolerance ?? null }], { start: second, end: second }, from);
  }
}

function onTrack(asked: IAskedMeasure, track: ITrack): IAskedMeasure {
  return asked.reader.type === "direction"
    ? { ...asked, reader: { ...asked.reader, track } }
    : asked;
}

/**
 * Tabulate only the frame values and rates that the directions actually ask for.
 * The table lives for one interval of one relation. At a cut each side can have
 * a different pose. Each direction still chooses its own samples and angle branch.
 */
function shareSamples(track: ITrack): ITrack {
  type Sample = ITrackEnd | IMeasureOpen;
  const left: Map<number | string, Sample> = new Map();
  const right: Map<number | string, Sample> = new Map();
  return {
    cuts: track.cuts,
    read(second: number, side: AutoMovieCompilerSide): Sample {
      const row: Map<number | string, Sample> = side === "left" ? left : right;
      const key: number | string = Object.is(second, -0) ? "-0" : second;
      const found: Sample | undefined = row.get(key);
      if (found !== undefined) return found;
      const value: Sample = track.read(second, side);
      row.set(key, value);
      return value;
    },
  };
}
