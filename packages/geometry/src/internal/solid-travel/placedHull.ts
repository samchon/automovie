import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import {
  MOTION_KEY_ONE,
  MOTION_KEY_ZERO,
  addMotionKeyFractions,
  compareMotionKeyFractions,
  divideMotionKeyFractions,
  multiplyMotionKeyFractions,
  roundMotionKeyFraction,
  scaleMotionKeyFraction,
  subtractMotionKeyFractions,
  toMotionKeyFraction,
  type IMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import type { ITraveller } from "./ITraveller";
import { rotateFractions } from "./rotateFractions";

/**
 * Place a convex core in the composed frame. For a disc use four exact
 * rim points as an inner hull, or the intersections of their tangent
 * lines as an outer hull. A mesh supplies its triangles separately.
 */
export function placedHull(
  solid: ITraveller.ISolid,
  rotation: IAutoMovieQuaternion,
  origin: readonly IMotionKeyFraction[] | null,
  rim?: { readonly direction: IAutoMovieVector3; readonly inner: boolean },
): readonly IMotionKeyFraction[] | null {
  const core = solid.body.cores?.[0];
  if (core === undefined) return null;
  const result: IMotionKeyFraction[] = [];
  const shape: ITraveller.ISolid["source"] = solid.source;
  if (shape.kind === "cylinder") {
    // The approximate normal only chooses the direction of the square.
    // For every rational t, (1-t²,2t)/(1+t²) lies exactly on the circle.
    const t = rim ? slope(rotation, rim.direction) : MOTION_KEY_ZERO;
    const square = multiplyMotionKeyFractions(t, t);
    const unit = divideMotionKeyFractions(toMotionKeyFraction(shape.radius), addMotionKeyFractions(MOTION_KEY_ONE, square));
    const u = multiplyMotionKeyFractions(unit, subtractMotionKeyFractions(MOTION_KEY_ONE, square));
    const v = multiplyMotionKeyFractions(unit, scaleMotionKeyFraction(t, 2n));
    let x = rim?.inner ? u : subtractMotionKeyFractions(u, v);
    let z = rim?.inner ? v : addMotionKeyFractions(u, v);
    for (let i = 0; i < 4; ++i) {
      push([x, toMotionKeyFraction(-shape.halfLength), z]);
      push([x, toMotionKeyFraction(shape.halfLength), z]);
      [x, z] = [scaleMotionKeyFraction(z, -1n), x];
    }
  } else {
    const vertices: Float64Array = core.vertices;
    for (let i: number = 0; i < vertices.length; i += 3)
      push([toMotionKeyFraction(vertices[i]!), toMotionKeyFraction(vertices[i + 1]!), toMotionKeyFraction(vertices[i + 2]!)]);
  }
  return result;

  function push(point: readonly IMotionKeyFraction[]): void {
    const turned: readonly IMotionKeyFraction[] = rotateFractions(rotation, point, false);
    for (let i: number = 0; i < 3; ++i)
      result.push(origin ? addMotionKeyFractions(origin[i]!, turned[i]!) : turned[i]!);
  }
}

/** Choose the antipodal direction whose half-angle chart has no pole. */
function slope(rotation: IAutoMovieQuaternion, normal: IAutoMovieVector3): IMotionKeyFraction {
  const axis = rotateFractions(rotation, [normal.x, normal.y, normal.z].map(toMotionKeyFraction), true);
  const x = axis[0]!;
  const z = axis[2]!;
  if (x.numerator === 0n || z.numerator === 0n) return MOTION_KEY_ZERO;
  const a = x.numerator < 0n ? scaleMotionKeyFraction(x, -1n) : x;
  const b = z.numerator < 0n ? scaleMotionKeyFraction(z, -1n) : z;
  const size = compareMotionKeyFractions(a, b) > 0 ? a : b;
  const u = roundMotionKeyFraction(divideMotionKeyFractions(a, size));
  const v = roundMotionKeyFraction(divideMotionKeyFractions(x.numerator < 0n ? scaleMotionKeyFraction(z, -1n) : z, size));
  return toMotionKeyFraction(v / (u + Math.sqrt(u * u + v * v)));
}
