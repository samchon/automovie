import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieMesh } from "@automovie/interface";

/**
 * Give the backs of hair ribbons corners of their own.
 *
 * `emitHumanHairRibbons` winds a ribbon both ways over the same corners, so
 * every edge belongs to four faces. A model may not hold such an edge, because
 * no surface has one. Here the back lies half the width of the hair behind the
 * front, as the far side of a round shaft does. It keeps the front's normals,
 * which face out of the head from either side.
 *
 * @param mesh Ribbons of `emitHumanHairRibbons`.
 */
export function thickenHumanHairRibbons(mesh: IAutoMovieMesh): IAutoMovieMesh {
  const { positions, normals, uvs, colors }: IAutoMovieMesh = mesh;
  const corners: number = positions.length / 3;
  const backs: number[] = new Array<number>(positions.length);
  for (let corner: number = 0; corner < corners; ++corner) {
    const at: number = 3 * corner;
    // The two corners of a station follow each other.
    const other: number = 3 * (corner ^ 1);
    const half: number = AutoMovieGeometryMath.hypot(
      positions[at]! - positions[other]!, positions[at + 1]! - positions[other + 1]!, positions[at + 2]! - positions[other + 2]!,
    ) / 2;
    for (let axis: number = 0; axis < 3; ++axis)
      backs[at + axis] = positions[at + axis]! - half * normals![at + axis]!;
  }
  return {
    ...mesh,
    positions: [...positions, ...backs],
    normals: [...normals!, ...normals!],
    uvs: [...uvs!, ...uvs!],
    colors: [...colors!, ...colors!],
    // Of the twelve corners of a piece the last six are its back.
    indices: Array.from(mesh.indices!, (value: number, entry: number): number => entry % 12 < 6 ? value : value + corners),
  };
}
