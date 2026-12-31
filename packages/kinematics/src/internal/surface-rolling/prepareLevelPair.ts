import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStaging,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { ICurveStretch } from "../least-work/ICurveStretch";
import type { IPlaceState } from "../least-work/IPlaceState";
import { curveStretch } from "../least-work/curveStretch";
import { movementIndex } from "../least-work/movementIndex";
import { poseBody } from "../least-work/poseBody";
import { holdsAt } from "../staged-motion/holdsAt";
import type { IRollingPair } from "./IRollingPair";
import { placeFixed } from "./placeFixed";

/**
 * Prepare the pair for a round side whose points stay equally low on a plane, as both ends of a
 * wheel do while its body turns on level ground.
 *
 * `touchSurface` lets the mean of equally low points stand for them, so the pair then has this one
 * point. A level line stays level under turns about the normal of the plane and under turns about
 * itself. So on the way from the root to the round side the turns about the normal come first, and
 * those about the line follow them. In the other order the first turn would tilt the axis of the
 * next one.
 *
 * A prism rolling about its parallel edges has the same point velocities at both ends of
 * each edge. A single end then suffices for the rate bound. The contact itself still uses
 * the original points.
 *
 * @returns The reductions to check on each span over a stationary plane.
 */
export function prepareLevelPair(
  staging: IAutoMovieResolvedStaging,
  pieces: readonly IAutoMovieResolvedPieces[],
  pair: IRollingPair,
  second: number,
  pieceIndex = movementIndex({ pieces }),
): readonly ILevelPair[] {
  const { flat, round, surface, touch } = pair;
  const { points } = surface;
  if (points.length < 2 || touch !== null || round.body < 0) return [];
  const lines = parallelEdges(points);
  if (!lines.length) return [];
  const under: IPlaceState | string = placeFixed(staging, pieces, flat, second, "right", undefined, pieceIndex);
  if (typeof under === "string") return [];

  const normal: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(under.at.rotation, { x: 0, y: 1, z: 0 });
  const { rig } = staging.bodies[round.body]!;
  const width: number = 6 + rig.coordinates.length;
  /** Its coordinates from the root outward. */
  const way: number[] = [];
  for (let link: number = round.link; link > 0; link = rig.links[link]!.parent) {
    const { first, count } = rig.links[link]!;
    way.unshift(...Array.from({ length: count }, (_, index) => first + index));
  }
  // Every possible edge at a knot sees the same pose and link derivatives.
  const read = (start: number) => {
    const own = pieceIndex.byBody.get(round.body)?.find((one) => holdsAt(one.interval, start, "right"));
    if (own && (own.holder >= 0 || own.parted?.length)) return null;
    const pose: IAutoMovieResolvedPose.IBody | string =
      poseBody(staging, pieces, round.body, start, "right", new Map(), undefined, pieceIndex);
    if (typeof pose === "string") return null;
    const swept = AutoMovieKinematicsTreeSweep.sweep({
      rig,
      pose,
      want: { derivatives: Int32Array.of(round.link) },
    });
    return swept.success ? { own, swept } : null;
  };
  let at: number | undefined;
  let seen: ReturnType<typeof read> = null;
  return lines.map(({ line, representatives }) => ({
    pair: {
      ...pair,
      surface: { ...surface, points: representatives },
    },
    holds: (part) => {
      if (at !== part.start) {
        seen = read(part.start);
        at = part.start;
      }
      if (!seen) return false;
      const { own, swept } = seen;
      if (own && own.interval.end < part.end) return false;
      const [x, y, z, w] = swept.value.frames.subarray(7 * round.link + 3, 7 * round.link + 7);
      const along: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
        { x: x!, y: y!, z: z!, w: w! },
        AutoMovieGeometryQuaternion.rotateVector(round.transform.rotation, line),
      );
      if (Math.abs(AutoMovieGeometryVector3.dot(along, normal)) > LEAN) return false;
      if (!own) return true;

      const change: Float64Array = swept.value.derivatives![0]!;
      /** Whether a turn about the line has come, after which none about the normal may follow. */
      // Only the single line can also yaw. For multiple edges the displacement
      // along each one must stay constant in world axes.
      let rolled: boolean = representatives.length > 1;
      const keeps = (turns: readonly IAutoMovieVector3[]): boolean => {
        const leaves = (axis: IAutoMovieVector3): number =>
          turns.reduce((sum, turn) => sum + AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.cross(axis, turn)), 0);
        if (!rolled && leaves(normal) <= LEAN) return true;
        rolled = true;
        return leaves(along) <= LEAN;
      };
      if (own.attitude) {
        const turns: readonly IAutoMovieVector3[] | null = turnsOf(curveStretch(own.attitude, part));
        if (!turns || !keeps(turns)) return false;
      }
      return way.every((coordinate) => {
        const curve = own.coordinates[coordinate];
        const { motion } = rig.coordinates[coordinate]!;
        if (!curve || motion === "slide") return true;
        const cut: ICurveStretch | null = curveStretch(curve, part);
        if (!cut) return false;
        if (cut.coefficients.every((one, order) => order === 0 || one === 0)) return true;
        const [ax, ay, az]: readonly number[] = [3, 4, 5].map((row) =>
          change[row * width + 6 + coordinate]!);
        return motion === "turn" && keeps([AutoMovieGeometryVector3.create(ax!, ay!, az!)]);
      });
    },
  }));
}

/** A line or repeated blocks of parallel edges in the declared order of the vertices. */
function parallelEdges(points: readonly IAutoMovieVector3[]): readonly IEdges[] {
  const { cross, length, mean, normalize, subtract } = AutoMovieGeometryVector3;
  const from = points[0]!;
  const size = Math.max(...points.map(length));
  const last = subtract(points.at(-1)!, from);
  if (length(last) > 0) {
    const line = normalize(last);
    if (points.every((point) => length(cross(line, subtract(point, from))) <= LEAN * size))
      return [{ line, representatives: [mean(points)] }];
  }
  const choices: IEdges[] = [];
  // Every accepted pairing covers all vertices. Keep the longer arm of each
  // pair to preserve the scale of the test for tied heights.
  for (let stride = 1; points.length % (2 * stride) === 0; stride *= 2) {
    const edge = subtract(points[stride]!, from);
    if (length(edge) === 0) continue;
    const line = normalize(edge);
    const representatives: IAutoMovieVector3[] = [];
    for (let i = 0; i < points.length; ++i) {
      if (i % (2 * stride) >= stride) continue;
      const a = points[i]!;
      const b = points[i + stride]!;
      if (length(cross(line, subtract(b, a))) > LEAN * size) break;
      representatives.push(length(a) >= length(b) ? a : b);
    }
    if (representatives.length * 2 === points.length) choices.push({ line, representatives });
  }
  return choices;
}

interface IEdges {
  readonly line: IAutoMovieVector3;
  readonly representatives: readonly IAutoMovieVector3[];
}

/** The axes about which an attitude turns away from its begin, in the axes in which it is stated. */
function turnsOf(cut: ICurveStretch | null): readonly IAutoMovieVector3[] | null {
  if (!cut) return null;
  const { coefficients, seconds } = cut;
  const [begin, ...changes] = [0, 1, 2, 3].map((order) => ({
    x: coefficients[order]!,
    y: coefficients[4 + order]!,
    z: coefficients[8 + order]!,
    w: coefficients[12 + order]!,
  }));
  const back = AutoMovieGeometryQuaternion.inverse(AutoMovieGeometryQuaternion.normalize(begin!));
  let span: number = 1;
  return changes.map((change) => {
    span *= seconds;
    const { x, y, z } = AutoMovieGeometryQuaternion.multiply(change, back);
    return AutoMovieGeometryVector3.create(x * span, y * span, z * span);
  });
}

/**
 * Sine by which a level line may lean. `touchSurface` counts points as equally low up to `1e-12` of
 * their size, and this leaves room for every turn on the way.
 */
const LEAN: number = 1e-13;

/** A round side of one point in place of several. */
interface ILevelPair {
  readonly pair: IRollingPair;

  /** Tells whether the points stay equally low over a part without a knot. */
  readonly holds: (part: IAutoMovieMotionInterval) => boolean;
}
