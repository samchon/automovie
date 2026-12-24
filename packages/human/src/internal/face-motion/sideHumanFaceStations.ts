import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanFaceSideStations } from "./IHumanFaceSideStations";
import type { IHumanFaceStations } from "./IHumanFaceStations";

/**
 * The stations of one side of a face in that side's own frame: metres forward, up and away from the
 * median plane.
 *
 * @param stations The stations of the face.
 * @param side +1 for the person's right, -1 for the left.
 */
export function sideHumanFaceStations(
  stations: IHumanFaceStations,
  side: 1 | -1,
): IHumanFaceSideStations {
  const { leftEye, ...right }: IHumanFaceStations = stations;
  const metres = ([x, y, z]: AutoMovieVector3Tuple, sign: 1 | -1 = 1): AutoMovieVector3Tuple => [
    x / 1000,
    y / 1000,
    sign * z / 1000,
  ];
  const own: IHumanFaceSideStations = {
    nasion: metres(right.nasion),
    pronasale: metres(right.pronasale),
    subnasale: metres(right.subnasale),
    stomion: metres(right.stomion),
    labraleInferius: metres(right.labraleInferius),
    sublabiale: metres(right.sublabiale),
    pogonion: metres(right.pogonion),
    menton: metres(right.menton),
    globe: metres(right.globe),
    endocanthion: metres(right.endocanthion),
    exocanthion: metres(right.exocanthion),
    cheilion: metres(right.cheilion),
    tragion: metres(right.tragion),
  };
  if (side === 1 || leftEye === undefined) return own;
  return {
    ...own,
    globe: metres(leftEye.globe, -1),
    endocanthion: metres(leftEye.endocanthion, -1),
    exocanthion: metres(leftEye.exocanthion, -1),
  };
}
