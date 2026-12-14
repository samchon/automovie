import type { IAutoMovieSoftSkin } from "@automovie/interface";

import type { ISoftBodySkinFace } from "./ISoftBodySkinFace";

/** Gather fully skinned faces incident to a demanded normal. */
export function prepareDemandedSoftBodySkinFaces(
  columns: number,
  rows: number,
  skin: IAutoMovieSoftSkin,
  slot: Int32Array<ArrayBufferLike>,
  normalSlots: readonly number[],
): ISoftBodySkinFace[] {
  const facesByOrder: Map<number, ISoftBodySkinFace> = new Map();
  for (const index of normalSlots) {
    const particle: number = skin.particles[index]!.particle;
    const column: number = particle % columns;
    const row: number = (particle - column) / columns;
    for (let r: number = row - 1; r <= row; ++r)
      for (let c: number = column - 1; c <= column; ++c) {
        if (r < 0 || c < 0 || r + 1 >= rows || c + 1 >= columns) continue;
        const p: number = r * columns + c;
        const triangles: readonly (readonly [number, number, number])[] = [
          [p, p + 1, p + columns + 1],
          [p, p + columns + 1, p + columns],
        ];
        for (const [side, [a, b, d]] of triangles.entries()) {
          if (a !== particle && b !== particle && d !== particle) continue;
          const sa: number = slot[a];
          const sb: number = slot[b];
          const sd: number = slot[d];
          if (sa < 0 || sb < 0 || sd < 0) continue;
          const order: number = p * 2 + side;
          let face: ISoftBodySkinFace | undefined = facesByOrder.get(order);
          if (face === undefined) {
            face = {
              order,
              corners: [sa * 3, sb * 3, sd * 3],
              normalPlaces: [],
            };
            facesByOrder.set(order, face);
          }
          face.normalPlaces.push(index * 3);
        }
      }
  }
  return [...facesByOrder.values()].sort(
    (left: ISoftBodySkinFace, right: ISoftBodySkinFace): number => left.order - right.order,
  );
}
