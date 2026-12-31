import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import * as AutoMovieGeometryResultOperations from "../../operations/AutoMovieGeometryResultOperations";
import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import type {
  IAutoMovieGarmentWearer,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;

/**
 * The level direction to the wearer's left, across a pair of its joints, or `+X`
 * for a wearer that states no pair.
 *
 * @param center A place whose nearest pair counts. Without it the first pair does.
 */
export function garmentLeftAxis(
  { joints, pairs = [] }: Pick<IAutoMovieGarmentWearer, "joints" | "pairs">,
  center?: IAutoMovieVector3,
): IAutoMovieResult<IAutoMovieVector3, IAutoMovieGeometryError, null> {
  if (!pairs.length) return { success: true, value: { x: 1, y: 0, z: 0 } };
  let found: readonly [IAutoMovieVector3, IAutoMovieVector3] | undefined;
  let least: number = Infinity;
  for (const [a, b] of pairs) {
    const left: IAutoMovieVector3 | undefined = joints[a];
    const right: IAutoMovieVector3 | undefined = joints[b];
    if (!left || !right) continue;
    const far: number = center ? apart(center, left, right) : 0;
    if (!found || far < least) {
      found = [left, right];
      least = far;
    }
  }
  if (found) {
    const [left, right] = found;
    const x: number = left.x - right.x;
    const z: number = left.z - right.z;
    const scale: number = Math.max(Math.abs(x), Math.abs(z));
    // A projected span smaller than the binary64 roundoff of rotating
    // the full span cannot distinguish yaw from a vertical alignment.
    // Detects arithmetic overflow in the projected span of the pair.
    if (
      scale > 16 * Number.EPSILON * Math.abs(left.y - right.y) &&
      scale < Infinity
    ) {
      const length: number = AutoMovieGeometryMath.hypot(x / scale, z / scale);
      return {
        success: true,
        value: { x: x / scale / length, y: 0, z: z / scale / length },
      };
    }
  }
  return refuseGeometry(
    "measurement",
    "Cannot orient the section from the supplied landmarks.",
    {
      path: "pairs",
      value: found ?? pairs,
      expected: "Two finite joint centres with distinct horizontal projections.",
      fix: "Supply both joints of a pair in the surface frame.",
    },
  );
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
