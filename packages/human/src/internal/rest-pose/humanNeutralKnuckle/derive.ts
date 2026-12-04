import type { AutoMovieQuaternionTuple, AutoMovieVector3Tuple, IAutoMovieHumanNeutralBody } from "@automovie/interface";
import { AutoMovieHumanNeutralTurn } from "../../../skeleton/AutoMovieHumanNeutralTurn";

export function derive(
  body: IAutoMovieHumanNeutralBody,
  side: "left" | "right",
  finger: string,
  hand: AutoMovieQuaternionTuple,
  line: AutoMovieVector3Tuple,
): AutoMovieQuaternionTuple {
  return AutoMovieHumanNeutralTurn.straighten(
    body,
    `${side}${finger}Proximal`,
    hand,
    line,
  );
}
