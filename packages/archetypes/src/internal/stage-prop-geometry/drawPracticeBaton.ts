import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
} from "@automovie/interface";

import type { AutoMovieArchetypePracticeBaton } from "../../models/weapons/AutoMovieArchetypePracticeBaton";
import { quantity } from "../authored-measures/quantity";
import { practiceBatonForm } from "./practiceBatonForm";

type Dimension = AutoMovieArchetypePracticeBaton.Dimension;

/** The drawn shaft of a practice baton. */
export function drawPracticeBaton(): readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, Dimension>[] {
  return [
    {
      part: "shaft",
      form: practiceBatonForm<Dimension>({
        diameter: quantity<Dimension>("diameter"),
        length: quantity<Dimension>("length"),
        hold: quantity<Dimension>("hold"),
        gripLength: quantity<Dimension>("gripLength"),
      }),
    },
  ];
}
