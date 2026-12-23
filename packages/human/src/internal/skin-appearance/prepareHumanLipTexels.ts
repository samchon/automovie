import type { IHumanLipTexels } from "./IHumanLipTexels";
import type { IHumanLipWeight } from "./IHumanLipWeight";

/**
 * Read the vermilion over the triangles of one rest skin for an image.
 *
 * Where a triangle reaches another owner, such as the oral lining, the share
 * fades with the weight of the corners that belong to the lips.
 *
 * @param reader The vermilion at a point.
 * @param positions Flat rest positions, metres.
 * @param corners Three vertices per triangle.
 * @param coordinates Three surface coordinates per vertex, the owner first.
 */
export function prepareHumanLipTexels(
  reader: IHumanLipWeight,
  positions: ArrayLike<number>,
  corners: ArrayLike<number>,
  coordinates: ArrayLike<number>,
): IHumanLipTexels {
  const owned = (corner: number): number => reader.owners[coordinates[3 * corners[corner]!]!]!;
  return {
    triangles: Uint8Array.from({ length: corners.length / 3 }, (_, t): number =>
      Math.max(owned(3 * t), owned(3 * t + 1), owned(3 * t + 2))),
    weigh(triangle, weights): number {
      const point: [number, number, number] = [0, 0, 0];
      let whole: number = 0;
      let own: number = 0;
      for (let k: number = 0; k < 3; ++k) {
        const weight: number = weights[k]!;
        const at: number = 3 * corners[3 * triangle + k]!;
        for (let d: number = 0; d < 3; ++d) point[d] = point[d]! + weight * positions[at + d]!;
        // A gutter texel continues the place, and not the share of an owner.
        if (weight <= 0) continue;
        whole += weight;
        own += weight * owned(3 * triangle + k);
      }
      return own === 0 ? 0 : (own / whole) * reader.weigh(...point);
    },
  };
}
