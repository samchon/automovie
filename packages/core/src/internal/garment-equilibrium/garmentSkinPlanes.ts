import type {
  IAutoMovieGarmentWearer,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieCoreGarmentContact as Contact } from "../../garment/AutoMovieCoreGarmentContact";
import type { IGarmentPlane } from "./IGarmentPlane";

/**
 * Freeze both closest points and their normal for one local solve.
 * The next contact query must update the weights as material slides.
 * Each candidate bounds only its own physical triangle pair.
 */
export function garmentSkinPlanes(
  pairs: readonly Contact.ISupport[],
  indices: readonly number[],
  waist: IAutoMovieVector3,
  skin: IAutoMovieGarmentWearer,
): IGarmentPlane[] {
  const { positions } = skin;
  return pairs.map(({ cloth, wearer, normal }): IGarmentPlane => {
    const { x, y, z } = normal;
    // Differentiate the distance at the two material witnesses. Choosing
    // an extremal vertex instead can move a near-parallel edge contact
    // outside the load recovery window. The full triangles still have
    // to clear one another in the independent sweep and final pose.
    let offset: number = 0;
    for (let j: number = 0; j < 3; ++j) {
      const i: number = 3 * skin.indices[3 * wearer.face + j]!;
      offset += wearer.weights[j]! * (x * (positions[i]! - waist.x) +
        y * (positions[i + 1]! - waist.y) + z * (positions[i + 2]! - waist.z));
    }
    return { x, y, z, offset, corners: indices.slice(3 * cloth.face, 3 * cloth.face + 3),
      weights: cloth.weights };
  });
}
