import type { AutoMovieCoreGarmentContact as Contact } from "@automovie/core";
import type { IAutoMovieGarmentWearer, IAutoMovieVector3 } from "@automovie/interface";

import type { ISkirtPlane } from "./ISkirtPlane";

/**
 * Freeze both closest points and their normal for one local solve.
 * The next contact query must update the weights as material slides.
 * Each candidate bounds only its own physical triangle pair.
 */
export function skirtSkinPlanes(
  pairs: readonly Contact.ISupport[],
  indices: readonly number[],
  waist: IAutoMovieVector3,
  skin: IAutoMovieGarmentWearer,
): ISkirtPlane[] {
  const { positions } = skin;
  return pairs.map(({ cloth, wearer, normal }): ISkirtPlane => {
    const { x, y, z } = normal;
    let offset: number = -Infinity;
    for (let j: number = 0; j < 3; ++j) {
      const i: number = 3 * skin.indices[3 * wearer.face + j]!;
      offset = Math.max(offset, x * (positions[i]! - waist.x) +
        y * (positions[i+1]! - waist.y) + z * (positions[i+2]! - waist.z));
    }
    return { x, y, z, offset, corners: indices.slice(3 * cloth.face, 3 * cloth.face + 3),
      weights: cloth.weights };
  });
}
