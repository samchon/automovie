import type { IAutoMovieHumanOralAnatomy } from "@automovie/interface";

import type { IHumanFaceStations } from "../../face-motion/IHumanFaceStations";
import { humanMouthCreate } from "../../head/mouth/humanMouthCreate";

/**
 * Build a generic adult face (millimetres, `+X` forward, `+Y` up, `+Z` right)
 * on the head of {@link createHumanTubeConstruction} scaled by `scale`: a mouth
 * whose stomion stands 42 mm below the head's frame and 100 mm before it, and
 * the face's landmarks about it, round values of an adult head (Farkas 1994).
 *
 * @param scale Size of the face. The teeth keep the means of their sex.
 * @param sex Masculine (-1) to feminine (1).
 */
export function createHumanSkinTubeFace(scale: number = 1, sex: number = 0): {
  mouth: IAutoMovieHumanOralAnatomy;
  faceLandmarks: IHumanFaceStations;
} {
  const stomion: number = 1508;
  const point = (
    x: number,
    y: number,
    z: number,
  ): [number, number, number] => [x * scale, y * scale, z * scale];
  const mouth: IAutoMovieHumanOralAnatomy = humanMouthCreate({
    stomion: stomion * scale,
    width: 25 * scale,
    upper: 8 * scale,
    lower: 10 * scale,
    subnasale: 1528 * scale,
    menton: [85 * scale, 1453 * scale],
    cervical: [55 * scale, 1453 * scale],
    sex,
    accuracy: 1e-4,
    gonion: 0,
    jaw: [10 * scale, 1528 * scale],
    contact: (u: number): number => (stomion - 1.5 * u * u) * scale,
    front: (y: number, z: number): number =>
      scale *
      (100 - (z / scale) * (z / scale) / 60 - (y / scale - stomion) * (y / scale - stomion) / 200),
  }).mouth;
  return {
    mouth,
    faceLandmarks: {
      nasion: point(100, 1590, 0),
      pronasale: point(125, 1545, 0),
      subnasale: point(108, 1528, 0),
      stomion: point(100, stomion, 0),
      labraleInferius: point(101, 1498, 0),
      sublabiale: point(95, 1488, 0),
      pogonion: point(98, 1470, 0),
      menton: point(85, 1453, 0),
      globe: point(80, 1580, 32),
      endocanthion: point(95, 1580, 16),
      exocanthion: point(88, 1580, 46),
      cheilion: point(90, stomion, 25),
      tragion: point(0, 1570, 72),
    },
  };
}
