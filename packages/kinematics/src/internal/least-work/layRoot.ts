import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IBodyBases } from "./IBodyBases";
import type { IRootAxes } from "./IRootAxes";
import { layTrack } from "./layTrack";
import { refuseLeastWork } from "./refuseLeastWork";
import { rideTrack } from "./rideTrack";
import { rootTracks } from "./rootTracks";
import { standCurve } from "./standCurve";

/** The curves of a root and what carries it. */
type IRoot = Pick<IAutoMovieResolvedPieces, "holder" | "place" | "attitude">;

/**
 * Lay the root of a body by its bases, along its way when it has one.
 *
 * Without a base the way counts by itself, and a root with neither has no curve.
 */
export function layRoot(
  staging: IAutoMovieResolvedStaging,
  body: number,
  life: IAutoMovieMotionInterval,
  bases: IBodyBases,
  axes: IRootAxes,
  way: IAutoMovieResolvedPieces | null,
): IAutoMovieStagingResult<IRoot> {
  if (bases.place.length === 0)
    return { success: true, value: { holder: way?.holder ?? -1, place: way?.place ?? null, attitude: way?.attitude ?? null } };
  const refuse = (reason: string): IAutoMovieStagingResult<never> =>
    refuseLeastWork("AutoMovieKinematicsBaseLaying.lay", {
      kind: "unsupported",
      value: `${life.start} s`,
      expected: "A root that has a place at the begin and all along its way",
      reason: `The root of ${staging.bodies[body]!.id} is moved by ${bases.place[0]!.name} and has no place. ${reason}`,
      fix: "State the start of the body, and lay what carries it.",
    });
  if (typeof axes.start === "string") return refuse(axes.start);

  const curves: IAutoMovieStagedCurve[] = [];
  for (const track of rootTracks(staging, body, life, axes.start, bases)) {
    const laid = layTrack(track);
    if (!laid.success) return laid;
    const own: IAutoMovieStagedCurve | Float64Array = laid.value ?? Float64Array.from(track.value!);
    const curve: IAutoMovieStagedCurve = own instanceof Float64Array ? standCurve(track.kind, own, life) : own;
    const ridden: IAutoMovieStagedCurve | string = way === null ? curve : rideTrack(track, curve, way, life);
    if (typeof ridden === "string") return refuse(ridden);
    curves.push(ridden);
  }
  return { success: true, value: { holder: way?.holder ?? -1, place: curves[0]!, attitude: curves[1]! } };
}
