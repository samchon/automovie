import type { AutoMovieQuaternionTuple, AutoMovieVector3Tuple, IAutoMovieHumanNeutralBody } from "@automovie/interface";
import { AutoMovieHumanSkeletonMath } from "../../../skeleton/AutoMovieHumanSkeletonMath";

import { arc } from "./arc";

export function straighten(
  body: IAutoMovieHumanNeutralBody,
  bone: string,
  previous: AutoMovieQuaternionTuple,
  line: AutoMovieVector3Tuple,
): AutoMovieQuaternionTuple {
  return AutoMovieHumanSkeletonMath.multiply(
    arc(
      AutoMovieHumanSkeletonMath.rotate(previous, body.direction(bone)),
      line,
    ),
    previous,
  );
}
