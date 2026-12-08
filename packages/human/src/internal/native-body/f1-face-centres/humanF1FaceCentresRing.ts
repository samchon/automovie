import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { AutoMovieHumanF1FaceCentres } from "../../../generation/AutoMovieHumanF1FaceCentres";
import { normalizeHumanDirection } from "../../kinematics/direction/normalizeHumanDirection";
import { humanF1FaceCentresAlong } from "./humanF1FaceCentresAlong";

/**
 * The ring between the neck and the head: the plane square to the path from the neck's base centre through the head's origin, through
 * the cervical point, the corner between the floor under the jaw and the neck's front. Its station is counted from the head's origin
 * along the path, negative below it.
 */
export function humanF1FaceCentresRing(neckBase: AutoMovieVector3Tuple, headOrigin: AutoMovieVector3Tuple, cervical: AutoMovieVector3Tuple): IPlane {
  const normal: AutoMovieVector3Tuple = normalizeHumanDirection(
    AutoMovieEngineSolidVector.sub(headOrigin, neckBase),
  );
  const station: number = AutoMovieEngineSolidVector.dot(
    AutoMovieEngineSolidVector.sub(cervical, headOrigin),
    normal,
  );
  return {
    point: humanF1FaceCentresAlong(headOrigin, normal, station),
    normal,
    station,
  };
}

type IPlane = AutoMovieHumanF1FaceCentres.IPlane;
