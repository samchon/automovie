import { powBinary64 } from "../../binary64/binary64Operations/powBinary64";
import type {
  IAutoMoviePrimitiveShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import { rotateVector } from "../../rotation/quaternion/rotateVector";
import { TRANSFORM_TOLERANCE } from "../../shot-contract/TRANSFORM_TOLERANCE";
import { UP } from "../../vectors/vector3/UP";
import { dot } from "../../vectors/vector3/dot";
import type { IModelRelated } from "./IModelRelated";

/**
 * The largest force across a bar at a site before it breaks at its root.
 *
 * The bar bears the moment at which the bending stress at its surface reaches
 * the strength, as the yield moments of `calculate_geometric_properties` in
 * sectionproperties `1e12d48b3c`
 * (`src/sectionproperties/analysis/section.py`) scale a unit moment. A round
 * section's modulus follows `calculate_centroidal_properties` there
 * (`post/post.py`): half the polar moment `π d⁴ / 32`, over the radius.
 *
 * The bar's own weight is left out.
 *
 * @param bar The bar in the site's frame.
 * @param root Where the bar is fixed, in the site's frame.
 * @param rupture Bending strength, pascals.
 * @returns Newtons.
 * @throws {Error} If the part is no round bar or the root lies at the site.
 */
export function bearModelBar(
  bar: IModelRelated,
  root: IAutoMovieVector3,
  rupture: number,
): number {
  if (!(rupture > 0 && rupture < Infinity))
    throw new Error(`its rupture of ${rupture} is not positive and finite`);
  const [only] = bar.solids;
  const shape: IAutoMoviePrimitiveShape | null =
    bar.solids.length === 1 && only![0].geometry.type === "primitive"
      ? only![0].geometry.shape
      : null;
  if (shape?.type !== "cylinder" && shape?.type !== "capsule")
    throw new Error("only one solid round bar bears a load across it");
  const reach: number = Math.abs(dot(root, rotateVector(only![1].rotation, UP)));
  if (!(reach > TRANSFORM_TOLERANCE && reach < Infinity))
    throw new Error("the bar is fixed at the site itself, so no force bends it");
  return (Math.PI * powBinary64(shape.radius, 3) * rupture) / (4 * reach);
}
