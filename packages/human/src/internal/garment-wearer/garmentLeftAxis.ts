import { AutoMovieGeometryResultOperations } from "@automovie/geometry";
import type {
  IAutoMovieGarmentWearer,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;

/** Project the directed hip or shoulder span onto the level measurement plane. */
export function garmentLeftAxis(
  joints: IAutoMovieGarmentWearer["joints"],
  segment: "pelvis" | "thorax" = "pelvis",
): IAutoMovieResult<IAutoMovieVector3, IAutoMovieGeometryError, null> {
  const left = segment === "pelvis" ? joints.leftUpperLeg : joints.leftUpperArm;
  const right = segment === "pelvis"
    ? joints.rightUpperLeg
    : joints.rightUpperArm;
  if (!left && !right && !Object.keys(joints).length)
    return { success: true, value: { x: 1, y: 0, z: 0 } };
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
    fix: "Supply both " + (segment === "pelvis" ? "hip" : "shoulder") + " centres in the surface frame.",
  });
}
