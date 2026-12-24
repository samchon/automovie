import { AutoMovieGeometryUnitStepOperations } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanFaceRegion } from "./IHumanFaceRegion";
import type { IHumanFaceSideStations } from "./IHumanFaceSideStations";
import type { IHumanFaceStations } from "./IHumanFaceStations";
import { sideHumanFaceStations } from "./sideHumanFaceStations";

/**
 * How much of the skin round each eye turns with its upper and its lower lid.
 *
 * A lid slides over the globe, so its share is a law of the angle about the centre of the globe. Skin
 * near the edge of a lid follows it wholly. The share ends where the lid passes to the brow above and
 * to the cheek below. The plane through the two canthi and the centre parts the lids.
 *
 * Derived: from the CC0 weights of MakeHuman's head, 0.94 at 15 degrees above and 0.4 at 30, 0.9 at 25
 * degrees below and 0.6 at 38.
 *
 * @reference [MPFB2](https://github.com/makehumancommunity/mpfb2), `weights.default.json` (CC0).
 *
 * @param region The skin of the head.
 * @param positions The whole skin, metres.
 * @param stations The stations of the face.
 * @returns The share of the upper and of the lower lid at each vertex of the whole skin.
 */
export function shareHumanLidSkin(
  region: IHumanFaceRegion,
  positions: ArrayLike<number>,
  stations: IHumanFaceStations,
): { upper: Float64Array; lower: Float64Array } {
  const upper: Float64Array = new Float64Array(positions.length / 3);
  const lower: Float64Array = new Float64Array(positions.length / 3);
  for (const side of [1, -1] as const) {
    const { globe, endocanthion, exocanthion }: IHumanFaceSideStations = sideHumanFaceStations(stations, side);
    const a: AutoMovieVector3Tuple = away(exocanthion, endocanthion);
    const b: AutoMovieVector3Tuple = away(globe, endocanthion);
    const normal: AutoMovieVector3Tuple = [
      a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0],
    ];
    const up: number = normal[1] < 0 ? -1 : 1;
    for (const v of region.vertices) {
      const out: number = side * positions[3 * v + 2]!;
      if (out <= 0) continue;
      const [x, y, z]: AutoMovieVector3Tuple = away(
        [positions[3 * v]!, positions[3 * v + 1]!, out], globe,
      );
      const angle: number = Math.atan2(y, x) * 180 / Math.PI;
      if (up * (x * normal[0] + y * normal[1] + z * normal[2]) >= 0)
        upper[v] = AutoMovieGeometryUnitStepOperations.smoothstepBetween(BROW[1], BROW[0], angle);
      else lower[v] = AutoMovieGeometryUnitStepOperations.smoothstepBetween(CHEEK[1], CHEEK[0], angle);
    }
  }
  return { upper, lower };
}

function away(p: AutoMovieVector3Tuple, from: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  return [p[0] - from[0], p[1] - from[1], p[2] - from[2]];
}

/** Degrees above the centre of the globe at which the share of the upper lid begins to fall and ends. */
const BROW: readonly [number, number] = [12, 42];

/** The same for the lower lid. */
const CHEEK: readonly [number, number] = [-22, -50];
