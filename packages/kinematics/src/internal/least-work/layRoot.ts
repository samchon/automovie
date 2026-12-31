import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { standCurve } from "../curve-writing/standCurve";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { stagedFinding } from "../staged-motion/stagedFinding";
import type { IBaseTrack } from "./IBaseTrack";
import type { IBodyBases } from "./IBodyBases";
import type { IKeyedCurves } from "./IKeyedCurves";
import type { IPlaceState } from "./IPlaceState";
import type { IRootAxes } from "./IRootAxes";
import { layTrack } from "./layTrack";
import { openFit } from "./openFit";
import { rideTrack } from "./rideTrack";
import { rootTracks } from "./rootTracks";

/**
 * Lay the root of a body by its bases, along its way when it has one.
 *
 * Without a base the way counts by itself, and a root with neither has no curve. One whose
 * begin nobody states stands from the begin on where its first base sets it.
 *
 * @param findings What is told is added here.
 * @param instants Seconds at which every fit reads its law.
 */
export function layRoot(
  staging: IAutoMovieResolvedStaging,
  body: number,
  life: IAutoMovieMotionInterval,
  bases: IBodyBases,
  axes: IRootAxes,
  way: IAutoMovieResolvedPieces | null,
  findings: StagedFinding[],
  curves?: IKeyedCurves,
  instants: readonly number[] = [],
): IRoot {
  if (bases.place.length === 0)
    return { holder: way?.holder ?? -1, place: way?.place ?? null, attitude: way?.attitude ?? null };
  const { id, start } = staging.bodies[body]!;
  const tell = (reason: string): void => {
    const finding: StagedFinding = stagedFinding("AutoMovieKinematicsBaseLaying.lay", {
      kind: "unsupported",
      value: `${life.start} s`,
      expected: "A root that has a place at the begin and all along its way",
      reason: `The root of ${id} is moved by ${bases.place[0]!.name} and has no place of its own there. ${reason}`,
      fix: "State the start of the body, and lay what carries it.",
    });
    // Where no start is stated, nothing that is stated is missed.
    findings.push(
      start === null
        ? { ...finding, kind: "missing", severity: "warning" }
        : finding,
    );
  };
  const begins: IPlaceState | null = typeof axes.start === "string"
    ? null
    : axes.start;
  if (typeof axes.start === "string") tell(axes.start);

  const [place, attitude] = rootTracks(staging, body, life, begins, bases, instants).map(
    (track: IBaseTrack): IAutoMovieStagedCurve | null => {
      const own: IAutoMovieStagedCurve | Float64Array | null = layTrack(
        track,
        findings,
        curves,
      );
      if (own === null) return null;
      const curve: IAutoMovieStagedCurve = own instanceof Float64Array
        ? standCurve(track.kind, own, life)
        : own;
      const ridden: IAutoMovieStagedCurve | string = way === null
        ? curve
        : rideTrack(track, curve, way, life, (from: number, to: number): void => {
            findings.push(openFit(track.name, track.tolerance, from, to));
          });
      if (typeof ridden !== "string") return ridden;
      tell(ridden);
      return null;
    },
  );
  return {
    holder: way?.holder ?? -1,
    place: place ?? way?.place ?? null,
    attitude: attitude ?? way?.attitude ?? null,
  };
}

/** The curves of a root and what carries it. */
type IRoot = Pick<IAutoMovieResolvedPieces, "holder" | "place" | "attitude">;
