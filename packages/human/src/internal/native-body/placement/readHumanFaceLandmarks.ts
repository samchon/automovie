import type {
  IAutoMovieHumanFaceLandmarks,
  IAutoMovieHumanOralAnatomy,
} from "@automovie/interface";

import type { placeHumanAssembly } from "./placeHumanAssembly";

/** Register the placed landmarks and the oral cut's midline menton in millimetres. */
export function readHumanFaceLandmarks(
  mouth: IAutoMovieHumanOralAnatomy,
  placed: Pick<ReturnType<typeof placeHumanAssembly>, "point">,
): IAutoMovieHumanFaceLandmarks {
  const [mentonX, mentonY] = mouth.menton;
  return {
    nasion: placed.point("nasion"),
    pronasale: placed.point("pronasale"),
    subnasale: placed.point("subnasale"),
    stomion: placed.point("stomion"),
    labraleInferius: placed.point("labraleInferius"),
    sublabiale: placed.point("sublabiale"),
    pogonion: placed.point("pogonion"),
    menton: [mentonX, mentonY, 0],
    globe: placed.point("globe"),
    endocanthion: placed.point("endocanthion"),
    exocanthion: placed.point("exocanthion"),
    cheilion: placed.point("cheilion"),
    tragion: placed.point("tragion"),
  };
}
