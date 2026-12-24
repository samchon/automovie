import {
  AutoMovieGeometryResultOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieGarmentWearer,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;

/**
 * The level direction to the wearer's left, across a pair of joints.
 *
 * @param center A place whose nearest pair counts. Without it the hips do.
 */
export function garmentLeftAxis(
  joints: IAutoMovieGarmentWearer["joints"],
  center?: IAutoMovieVector3,
): IAutoMovieResult<IAutoMovieVector3, IAutoMovieGeometryError, null> {
  if (!Object.keys(joints).length)
    return { success: true, value: { x: 1, y: 0, z: 0 } };
  let [left, right] = [joints.leftUpperLeg, joints.rightUpperLeg];
  let name: string = "hip";
  const { leftUpperArm, rightUpperArm } = joints;
  if (
    center && leftUpperArm && rightUpperArm &&
    (!left || !right ||
      apart(center, leftUpperArm, rightUpperArm) < apart(center, left, right))
  )
    [left, right, name] = [leftUpperArm, rightUpperArm, "shoulder"];
  if (left && right) {
    const x: number = left.x - right.x;
    const z: number = left.z - right.z;
    const scale: number = Math.max(Math.abs(x), Math.abs(z));
    // A projected span smaller than the binary64 roundoff of rotating
    // the full span cannot distinguish yaw from a vertical alignment.
    // Detects arithmetic overflow in the projected hip/shoulder span.
    if (
      scale > 16 * Number.EPSILON * Math.abs(left.y - right.y) &&
      scale < Infinity
    ) {
      const length: number = Math.hypot(x / scale, z / scale);
      return {
        success: true,
        value: { x: x / scale / length, y: 0, z: z / scale / length },
      };
    }
  }
  return refuseGeometry("measurement", "Cannot orient the section from the supplied landmarks.", {
    path: "joints",
    value: { left, right },
    expected: "Two finite joint centres with distinct horizontal projections.",
    fix: `Supply both ${name} centres in the surface frame.`,
  });
}

/** Distance from a point to the middle of two others. */
function apart(
  at: IAutoMovieVector3,
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
): number {
  return AutoMovieGeometryVector3.distance(
    at,
    AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.add(a, b), 0.5),
  );
}
