import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigReadingOperations,
  AutoMovieGeometryRotationOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieStagingRotation,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ReadOperand } from "./ReadOperand";

/**
 * Compose successive local turns on the right. Leave the final quaternion's
 * length for the ordinary check, including when it is the only rotation. An angle
 * that has no number turns nothing, beside its finding.
 *
 * @reference [Shoemake, 1985](https://www.cs.cmu.edu/~kiranb/animation/p245-shoemake.pdf): composition of rotations.
 * @reference [Ozz Animation](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d99f/include/ozz/base/maths/quaternion.h): direction alignment and quaternion products.
 */
export function orientRotation(
  report: AutoMovieGeometryRigReadingOperations.IReadingReport,
  segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  stated: IAutoMovieStagingRotation,
  read: ReadOperand,
): IAutoMovieQuaternion {
  if (!stated.align && !stated.turns) return stated;
  const { x, y, z, w } = stated;
  let from: IAutoMovieQuaternion | undefined = stated.align
    ? aligned(report, [...segments, "align"], stated.align)
    : undefined;
  if (stated.turns)
    for (const [index, turn] of stated.turns.entries()) {
      const degrees: number | null = read(turn.degrees, [
        ...segments,
        "turns",
        index,
        "degrees",
      ]);
      if (degrees === null || degrees === 0) continue;
      const next: IAutoMovieQuaternion = AutoMovieGeometryRotationOperations.axisAngle(
        AXES[turn.axis],
        degrees,
      );
      from = from ? AutoMovieGeometryQuaternion.multiply(from, next) : next;
    }
  if (!from) return { x, y, z, w };
  return w === 1 && x === 0 && y === 0 && z === 0
    ? from
    : AutoMovieGeometryQuaternion.multiply(from, stated);
}

function aligned(
  report: AutoMovieGeometryRigReadingOperations.IReadingReport,
  segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  { ahead, up, reflect }: IAutoMovieStagingRotation.IAlignment,
): IAutoMovieQuaternion | undefined {
  if (ahead.x === 0 && ahead.y === 0 && ahead.z === 0) {
    AutoMovieGeometryRigReadingOperations.addFinding(report, {
      kind: "range",
      segments: [...segments, "ahead"],
      value: [ahead.x, ahead.y, ahead.z],
      expected: "A nonzero forward direction",
      reason: "A zero vector gives no direction for the local Z axis. The initial axes are unchanged.",
      fix: "Give a nonzero direction or leave out the alignment.",
      remedy: { at: segments },
    });
    return undefined;
  }
  const forward: IAutoMovieVector3 = image(ahead);
  if (up) {
    const side: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(image(up), forward);
    if (side.x !== 0 || side.y !== 0 || side.z !== 0) {
      const z: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(forward);
      const x: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(side);
      return AutoMovieGeometryMath.quaternionFromBasis(x, AutoMovieGeometryVector3.cross(z, x), z);
    }
    AutoMovieGeometryRigReadingOperations.addFinding(report, {
      kind: "range",
      segments: [...segments, "up"],
      value: [up.x, up.y, up.z],
      expected: "An up direction independent of the forward direction",
      reason: "The up direction has no component perpendicular to the local Z axis. Only the forward direction is used.",
      fix: "Give an independent direction or leave out the up direction.",
      remedy: { at: [...segments, "up"] },
    });
  }
  return AutoMovieGeometryRotationOperations.shortestArcBetween(AXES.z, forward);

  function image(direction: IAutoMovieVector3): IAutoMovieVector3 {
    return reflect
      ? { ...direction, [reflect]: -direction[reflect] }
      : direction;
  }
}

const AXES: Readonly<Record<"x" | "y" | "z", IAutoMovieVector3>> = {
  x: { x: 1, y: 0, z: 0 },
  y: { x: 0, y: 1, z: 0 },
  z: { x: 0, y: 0, z: 1 },
};
