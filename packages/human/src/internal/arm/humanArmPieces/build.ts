import type { IAutoMovieHumanArmPiece } from "@automovie/interface";
import { AutoMovieHumanDeltoidSpan } from "../../../generation/AutoMovieHumanDeltoidSpan";
import { AutoMovieHumanElbowSpan } from "../../../generation/AutoMovieHumanElbowSpan";
import { AutoMovieHumanForearmBelly } from "../../../generation/AutoMovieHumanForearmBelly";
import { AutoMovieHumanUpperArmCompartments } from "../../../generation/AutoMovieHumanUpperArmCompartments";
import { AutoMovieHumanWristSpan } from "../../../generation/AutoMovieHumanWristSpan";

export function build(
  input: IAutoMovieHumanArmPiece.IInputs,
): IAutoMovieHumanArmPiece[] {
  return [
    AutoMovieHumanDeltoidSpan.piece(input),
    AutoMovieHumanUpperArmCompartments.piece(input),
    AutoMovieHumanElbowSpan.piece(input),
    AutoMovieHumanForearmBelly.piece(input),
    AutoMovieHumanWristSpan.piece(input),
  ];
}
