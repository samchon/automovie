import { AutoMovieGeometryMath, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieResolvedLink,
  IAutoMovieResolvedRig,
  IAutoMovieVector3,
} from "@automovie/interface";

import { isCoupled } from "../joint-keeping/isCoupled";

/**
 * Sum of the middle turns of both answers of a joint with three turns, degrees, or `null` where it has only one.
 *
 * Half turns about the outer axes make twice the angle between these about the middle one. The joint
 * has only one answer where its axes are not square, or where something reads one of its turns by itself.
 */
export function mirrorMiddleSum(
  rig: IAutoMovieResolvedRig,
  { joint, first }: Pick<IAutoMovieResolvedLink, "joint" | "first">,
): number | null {
  const { motion } = rig.rig.joints![joint]!;
  if (
    motion.type !== "axes" ||
    motion.axes.some((axis) => axis.motion !== "turn")
  )
    return null;
  for (let offset: number = 0; offset < 3; ++offset) {
    const coordinate: number = first + offset;
    if (rig.coordinates[coordinate]!.by !== null || isCoupled(rig, coordinate) || isCrank(rig, coordinate))
      return null;
  }
  const [a, b, c] = motion.axes.map(({ direction }) => direction) as [
    IAutoMovieVector3,
    IAutoMovieVector3,
    IAutoMovieVector3,
  ];
  if (
    Math.abs(AutoMovieGeometryVector3.dot(a, b)) > SQUARE ||
    Math.abs(AutoMovieGeometryVector3.dot(b, c)) > SQUARE
  )
    return null;
  return 2 * AutoMovieGeometryMath.atan2(
    AutoMovieGeometryVector3.dot(AutoMovieGeometryVector3.cross(c, a), b),
    AutoMovieGeometryVector3.dot(c, a),
  ) * DEGREE;
}

/** Whether a coordinate turns a crank. A whole turn brings its slide back, but a half turn moves it. */
function isCrank(
  { couplings }: Pick<IAutoMovieResolvedRig, "couplings">,
  coordinate: number,
): boolean {
  return couplings.some((one) => one.type === "rod" && one.leader === coordinate);
}

/** Cosine below which two axes are square to each other. */
const SQUARE: number = 1e-9;

const DEGREE: number = 180 / Math.PI;
