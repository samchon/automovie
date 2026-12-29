import type {
  AutoMovieCompilerSide,
  AutoMovieResolvedNumbers,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingAimFrame,
  IAutoMovieStagingAnswer,
  IAutoMovieStagingGoal,
  IAutoMovieVector3,
} from "@automovie/interface";

import { freeSince } from "../least-work/freeSince";
import { measureTurns } from "../least-work/measureTurns";
import type { ITrack } from "../motion-measuring/ITrack";
import { boundNumber } from "../motion-measuring/boundNumber";
import { frameParts } from "../motion-measuring/frameParts";
import { prepareTrack } from "../motion-measuring/prepareTrack";
import { resolveMeasures } from "../motion-measuring/resolveMeasures";
import type { IReportBasis } from "./IReportBasis";
import { askMeasures } from "./askMeasures";
import { askedTime } from "./askedTime";
import { untestedAnswer } from "./untestedAnswer";
import { walkDirections } from "./walkDirections";

/**
 * Tell how far a goal was reached: each wanted direction and both speeds of a frame, or the
 * measure that it wants.
 *
 * A single moment is read before what happens at it. The speed of a body that nothing bears
 * behind the moment is the exception, because it is the one with which the body leaves.
 */
export function answerGoal(
  { context, masses, reads, wanted }: IReportBasis,
  number: number,
): readonly IAutoMovieStagingAnswer[] {
  const resolved: IAutoMovieResolvedStatement = context.staging.statements[number]!;
  const { aim, when } = resolved.statement as AutoMovieResolvedNumbers<IAutoMovieStagingGoal>;
  const explicitSide: AutoMovieCompilerSide | undefined =
    when.type === "moment" ? when.side : undefined;
  const time = askedTime(context, resolved);
  if (typeof time === "string")
    return [untestedAnswer(context.motion.interval, null, time)];
  const { interval, side } = time;
  if (aim.type === "measure") {
    const { readers, aim: wanted } = resolveMeasures(
      resolved,
      context.schedule.seconds,
    );
    return askMeasures(
      context,
      null,
      [{ reader: readers[0]!, bounds: wanted!, tolerance: wanted!.tolerance }],
      interval,
      side,
    );
  }

  let shared: ITrack | undefined;
  const answers: IAutoMovieStagingAnswer[] = walkDirections(context, resolved, aim.hold, aim.tolerance, interval.start).flatMap(
    ({ direction, asked }) => {
      if (typeof asked === "string") return [untestedAnswer(interval, direction, asked)];
      const { reader } = asked;
      if (reader.type !== "direction" || reader.surfaces >= 0)
        return askMeasures(context, direction, [asked], interval, side);
      // Each direction keeps its own bounds and continuation through turns.
      // Only the frame pair on this interval is common to all six.
      shared ??= shareTrack(prepareTrack(context, reader.from, reader.to, interval));
      return askMeasures(context, direction, [{ ...asked, reader: { ...reader, track: shared } }], interval, side);
    },
  );
  const { linear, angular } = aim.velocity ?? {};
  if (linear !== undefined)
    answers.push(...speed("velocity.linear", false, linear, aim.speedTolerance));
  if (angular !== undefined)
    answers.push(...speed("velocity.angular", true, angular, aim.turnTolerance));
  if (aim.turns !== undefined) {
    // A pair of attitudes cannot tell how many turns came between.
    // The whole free interval must be present in the played motion.
    const second = time.whole.start;
    const frame = resolved.frames[1]!;
    const since = frame.type === "fixed"
      ? freeSince(masses, frame.body, second)
      : null;
    if (since === null || since < context.motion.interval.start)
      answers.push(untestedAnswer(interval, "turns", "count of whole turns"));
    else {
      const at = { start: second, end: second };
      const { staging, schedule, pieces, tracks, motion } = context;
      const measured = measureTurns(
        {
          staging,
          schedule,
          pieces,
          tracks,
          reads,
          masses,
          wanted,
          interval: motion.interval,
          clearances: [],
          last: null,
        },
        number,
        aim.turns,
        since,
        second,
      );
      if (typeof measured === "string")
        answers.push(untestedAnswer(at, "turns", measured));
      else {
        const remains = { unit: "deg", value: measured.remains } as const;
        answers.push({
          interval: at,
          part: "turns",
          worst: second,
          outcome: measured.weight <= 1
            ? { type: "met", remains, by: "samples" }
            : { type: "nearest", remains, against: [] },
        });
      }
    }
  }
  return answers;

  function speed(
    part: string,
    turning: boolean,
    want: IAutoMovieVector3,
    tolerance: AutoMovieResolvedNumbers<IAutoMovieStagingAimFrame>["speedTolerance"],
  ): readonly IAutoMovieStagingAnswer[] {
    const [from, to] = resolved.frames;
    const moved: readonly number[] = frameParts(to!).flatMap(
      (one) => (one.type === "derived" ? [...one.bodies] : [one.body]),
    );
    const leaves: boolean = masses.some(({ bodies, interval: free, load }) =>
      load === null && free.start <= interval.start && interval.start < free.end && moved.some((
        body,
      ) => bodies.includes(body)));
    const seen: AutoMovieCompilerSide = explicitSide ?? (leaves ? "right" : side);
    return askMeasures(
      context,
      part,
      [
        {
          reader: { type: "speed", from: from!, to: to!, turning, want },
          bounds: { least: null, most: boundNumber(0) },
          tolerance: tolerance ?? null,
        },
      ],
      interval,
      seen,
    );
  }
}

/** Reuse a pose only at the same time and on the same side of a cut. */
function shareTrack(track: ITrack): ITrack {
  const left = new Map<number, ReturnType<ITrack["read"]>>();
  const right = new Map<number, ReturnType<ITrack["read"]>>();
  return {
    cuts: track.cuts,
    read(second, side) {
      const samples = side === "left" ? left : right;
      const known = samples.get(second);
      if (known) return known;
      const sample = track.read(second, side);
      samples.set(second, sample);
      return sample;
    },
  };
}
