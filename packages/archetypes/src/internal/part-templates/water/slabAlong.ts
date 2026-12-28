import { BY_VOLUME } from "../mechanism/BY_VOLUME";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";

/**
 * A board or a deck along a boat, whose section is an upright rectangle at each of its stations.
 *
 * @param stations The places along the boat, each with the two sides and the two heights there.
 */
export function slabAlong(
  material: IPartSolid["material"],
  stations: readonly Readonly<{
    z: PartMeasure;
    x: readonly [PartMeasure, PartMeasure];
    y: readonly [low: PartMeasure, high: PartMeasure];
  }>[],
): IPartSolid {
  return {
    ...BY_VOLUME,
    material,
    at: [0, 0, 0],
    shape: {
      type: "loft",
      outer: stations.map(({ z, x: [near, far], y: [low, high] }) => [
        { x: near, y: low, z },
        { x: far, y: low, z },
        { x: far, y: high, z },
        { x: near, y: high, z },
      ]),
    },
  };
}
