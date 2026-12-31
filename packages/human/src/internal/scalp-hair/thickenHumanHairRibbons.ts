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
  const both: number[] = new Array<number>(2 * positions.length);
  const front: number = positions.length;
  for (let i: number = 0; i < front; ++i) both[i] = positions[i]!;
  // The pair of corners at a station has one width. Form both backs
  // directly in the result, once the front is in place.
  const faces: number[] = repeat(normals!);
  for (let at: number = 0; at < front; at += 6) {
    const half: number = AutoMovieGeometryMath.hypot(
      both[at]! - both[at + 3]!,
      both[at + 1]! - both[at + 4]!,
      both[at + 2]! - both[at + 5]!,
    ) / 2;
    for (let i: number = at; i < at + 6; ++i)
      both[front + i] = both[i]! - half * faces[i]!;
  }
  // Of the twelve corners of a piece the last six are its back.
  const source = mesh.indices!;
  const indices: number[] = new Array<number>(source.length);
  for (let i: number = 0; i < indices.length; ++i)
    indices[i] = i % 12 < 6 ? source[i]! : source[i]! + corners;
  return {
    ...mesh,
    positions: both,
    normals: faces,
    uvs: repeat(uvs!),
    colors: repeat(colors!),
    indices,
  };
}

/** Copy each attribute to the front and back in a single pass. */
function repeat(source: ArrayLike<number>): number[] {
  const n: number = source.length;
  const out: number[] = new Array<number>(2 * n);
  for (let i: number = 0; i < n; ++i) {
    const value = source[i]!;
    out[i] = value;
    out[n + i] = value;
  }
  return out;
}
