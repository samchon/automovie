import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieRigFreedom,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import type { IBaseUse } from "./IBaseUse";
import type { IBodyBases } from "./IBodyBases";
import type { IRootAxes } from "./IRootAxes";
import { coordinateFreedom } from "./coordinateFreedom";
import { coordinateTolerance } from "./coordinateTolerance";
import { followCouplings } from "./followCouplings";
import { layRoot } from "./layRoot";
import { layTrack } from "./layTrack";
import { readBases } from "./readBases";
import { readKnot } from "./readKnot";
import { rootAxes } from "./rootAxes";
import { statedStart } from "./statedStart";

type IErrors = (IAutoMovieStagingResult<never> & { success: false })["errors"][number][];

/**
 * Lay the bases of one body, with all that is refused of any of them.
 *
 * @param ground What was laid before, with every body that its root follows, and the frames of
 *   the movements without some statements.
 * @param way What a path or its mass gives its root, or `null`.
 */
export function layBody(
  ground: {
    readonly staging: IAutoMovieResolvedStaging;
    readonly schedule: IAutoMovieResolvedSchedule;
    readonly pieces: readonly IAutoMovieResolvedPieces[];
    readonly tracks: readonly AutoMovieKinematicsFrameReading.ITrack[];
  },
  body: number,
  way: IAutoMovieResolvedPieces | null,
): IAutoMovieStagingResult<IAutoMovieResolvedPieces> {
  const { staging, schedule } = ground;
  const { id, rig, start, from, to } = staging.bodies[body]!;
  const second = (moment: number): number => (Number.isNaN(schedule.seconds[moment]!) ? schedule.seconds[1]! : schedule.seconds[moment]!);
  const life: IAutoMovieMotionInterval = { start: second(from), end: second(to) };
  const axes: IRootAxes = rootAxes(ground, body, way, life.start);
  const read: IAutoMovieStagingResult<IBodyBases> = readBases(staging, schedule, body, axes);
  if (!read.success) return read;
  const bases: IBodyBases = read.value;

  const errors: IErrors = [];
  const still: Float64Array = Float64Array.from(rig.coordinates, (one, index: number): number => start?.values[index] ?? one.rest);
  const coordinates: (IAutoMovieStagedCurve | null)[] = rig.coordinates.map((one, index: number): IAutoMovieStagedCurve | null => {
    const stated = statedStart(staging, body, index);
    const freedom: IAutoMovieRigFreedom | null = coordinateFreedom(rig, index);
    const laid = layTrack({
      name: `${id} ${one.of}${one.axis === null ? "" : ` ${one.axis}`}`,
      kind: "scalar",
      life,
      value: stated.value ? [start!.values[index]!] : null,
      rate: stated.rate ? [start!.rates[index]!] : null,
      open: !stated.rate,
      limits: { speed: freedom?.speed ?? null, acceleration: freedom?.acceleration ?? null },
      tolerance: coordinateTolerance(rig, index, staging.staging.tolerance),
      time: staging.staging.tolerance.time,
      uses: bases.coordinates[index]!,
    });
    if (!laid.success) errors.push(...laid.errors);
    if (!laid.success || laid.value === null) return null;
    if (laid.value instanceof Float64Array) {
      still[index] = laid.value[0]!;
      return null;
    }
    still[index] = readKnot(laid.value, life.start, "right").value[0]!;
    return laid.value;
  });
  const root = layRoot(staging, body, life, bases, axes, way);
  if (!root.success) errors.push(...root.errors);
  if (!root.success || errors.length > 0) return { success: false, value: null, errors };

  const named: ReadonlySet<number> = new Set(
    bases.coordinates.flatMap((uses: readonly IBaseUse[], index: number): number[] => (uses.length > 0 ? [index] : [])),
  );
  return { success: true, value: { body, interval: life, ...root.value, ...followCouplings(staging, body, life, named, { coordinates, still }) } };
}
