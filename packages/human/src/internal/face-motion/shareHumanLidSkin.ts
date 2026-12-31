import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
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
 * Derived: fitted to reference adult eyelid skinning weights, 0.94 at 15 degrees above and 0.4 at 30, 0.9 at 25
 * degrees below and 0.6 at 38.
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
  function frame(side: 1 | -1) {
    const { globe, endocanthion, exocanthion }: IHumanFaceSideStations = sideHumanFaceStations(
      stations,
      side,
    );
    const normal: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(
      AutoMovieGeometrySolidVector.sub(exocanthion, endocanthion),
      AutoMovieGeometrySolidVector.sub(globe, endocanthion),
    );
    const up: number = normal[1] < 0 ? -1 : 1;
    return { globe, normal, up };
  }
  const right = frame(1);
  const left = frame(-1);
  for (const v of region.vertices) {
    const z: number = positions[3 * v + 2]!;
    if (z === 0) continue;
    const { globe, normal, up } = z > 0 ? right : left;
    const from: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(
      [positions[3 * v]!, positions[3 * v + 1]!, Math.abs(z)],
      globe,
    );
    const angle: number = AutoMovieGeometryMath.atan2(from[1], from[0]) * 180 /
      Math.PI;
    if (up * AutoMovieGeometrySolidVector.dot(from, normal) >= 0)
      upper[v] =
        AutoMovieGeometryUnitStepOperations.smoothstepBetween(BROW[1], BROW[0], angle);
    else lower[v] =
      AutoMovieGeometryUnitStepOperations.smoothstepBetween(CHEEK[1], CHEEK[0], angle);
  }
  return { upper, lower };
}

/** Degrees above the centre of the globe at which the share of the upper lid begins to fall and ends. */
const BROW: readonly [number, number] = [12, 42];

/** The same for the lower lid. */
const CHEEK: readonly [number, number] = [-22, -50];
