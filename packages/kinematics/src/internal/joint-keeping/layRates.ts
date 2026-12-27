import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { AutoMovieKinematicsCoordinateTolerance } from "../../services/AutoMovieKinematicsCoordinateTolerance";
import { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import { overwriteCurve } from "../curve-writing/overwriteCurve";
import { standCurve } from "../curve-writing/standCurve";
import { placeFinding } from "../finding-placing/placeFinding";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { rampAt } from "../root-carrying/rampAt";
import { statementInterval } from "../schedule-setting/statementInterval";
import type { IRateRun } from "./IRateRun";
import { statedBy } from "./statedBy";
import { takeOver } from "./takeOver";

/**
 * Write what one coordinate does while it runs at stated rates.
 *
 * A run states no value, so it begins at the one that is there, with the speed that is there. It
 * is laid again when a way before it has got another end. The same begin gives the same curve.
 *
 * Behind a run the coordinate stays where that has led it until a base states it. A way that sets
 * off from there is laid later over this rest.
 *
 * @param pieces The curves of one body over its whole life, without additions.
 * @param from The first second at which a run may begin. Earlier ones stay as they are.
 * @param tell Where to place rate findings. A provisional pass leaves them to the final pass.
 */
export function layRates(
  timed: ITimed,
  pieces: IAutoMovieResolvedPieces,
  coordinate: number,
  from: number,
  tell: IPasses["tell"] | null = timed.passes.tell,
): IAutoMovieStagingResult<IAutoMovieResolvedPieces> {
  const { staging, schedule, rates } = timed;
  const { body, interval: life } = pieces;
  const { rig, start } = staging.bodies[body]!;
  const runs: readonly IRateRun[] = rates
    .filter((one) => one.body === body && one.coordinate === coordinate && one.interval.start >= from)
    .sort((a, b) => a.interval.start - b.interval.start);
  if (runs.length === 0) return { success: true, value: pieces };

  const bases: readonly IAutoMovieMotionInterval[] = staging.statements.flatMap(
    ({ statement }, number) =>
      statement.type === "base" && statedBy(staging, [number])(body, coordinate)
        ? [statementInterval(staging, schedule.seconds, number)]
        : [],
  );
  let entry: IAutoMovieResolvedPieces = pieces;
  for (const { interval, rate, ramp, statement } of runs) {
    const time: IAutoMovieMotionInterval = {
      start: Math.max(life.start, interval.start),
      end: Math.min(life.end, interval.end),
    };
    if (!(time.start < time.end)) continue;
    const before: IAutoMovieStagedCurve | null = entry.coordinates[coordinate]!;
    const [values, speeds]: readonly [Float64Array, Float64Array] = [
      Float64Array.of(entry.still[coordinate]!),
      new Float64Array(1),
    ];
    const isFirst: boolean = time.start === life.start;
    if (before !== null)
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(before, time.start, isFirst ? "right" : "left", values, speeds, 0);
    const { findings, ...curve } = AutoMovieKinematicsPathTiming.integrate({
      rate,
      interval: time,
      ramp,
      value: values[0]!,
      // At its first second a body moves as its start says.
      speed: isFirst ? (start?.rates[coordinate] ?? 0) : speeds[0]!,
      tolerance: AutoMovieKinematicsCoordinateTolerance.read({ rig, coordinate, tolerance: staging.staging.tolerance }),
    });
    if (tell !== null)
      for (const finding of findings)
        tell(placeFinding(staging, statement, finding), time.start);
    const until: number = Math.min(
      life.end,
      ...bases.filter(({ end }) => end > time.end).map((base) => Math.max(base.start, time.end)),
    );
    const written: IAutoMovieStagedCurve = overwriteCurve({
      kind: "scalar",
      // A constant base is stored in still, but must resume behind the run.
      before: before ?? (until < life.end ? standCurve("scalar", values, life) : null),
      curve,
      values,
      time: { start: time.start, end: until },
      life,
    });
    const over: IAutoMovieStagingResult<IAutoMovieResolvedPieces> = takeOver(
      timed,
      {
        ...entry,
        coordinates: entry.coordinates.map((one, index) => (index === coordinate
          ? written
          : one)),
      },
      [
        {
          freedom: coordinate,
          second: until,
          ramp: rampAt(timed, body, coordinate, until),
        },
      ],
    );
    if (!over.success) return over;
    entry = over.value;
  }
  return { success: true, value: entry };
}
