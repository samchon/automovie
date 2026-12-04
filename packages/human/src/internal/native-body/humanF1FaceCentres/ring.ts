import type { AutoMovieVector3Tuple } from "@automovie/interface";
import type { AutoMovieHumanF1FaceCentres } from "../../../generation/AutoMovieHumanF1FaceCentres";

import { sub } from "./sub";
import { dot } from "./dot";
import { along } from "./along";
import { unit } from "./unit";

type IPlane = AutoMovieHumanF1FaceCentres.IPlane;

export function ring(neckBase: AutoMovieVector3Tuple, headOrigin: AutoMovieVector3Tuple, cervical: AutoMovieVector3Tuple): IPlane {
  const normal: AutoMovieVector3Tuple = unit(sub(headOrigin, neckBase));
  const station: number = dot(sub(cervical, headOrigin), normal);
  return { point: along(headOrigin, normal, station), normal, station };
}
