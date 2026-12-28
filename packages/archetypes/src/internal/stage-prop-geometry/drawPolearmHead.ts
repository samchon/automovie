import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
} from "@automovie/interface";

import type { AutoMovieArchetypePolearm } from "../../models/weapons/AutoMovieArchetypePolearm";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { polearmHeadForms } from "./polearmHeadForms";

type Dimension = AutoMovieArchetypePolearm.Dimension;

/** The drawn socket and blade of a polearm's head, whose axes both start at their lower end. */
export function drawPolearmHead(): readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, Dimension>[] {
  const headLength = quantity<Dimension>("headLength");
  const socketLength = quantity<Dimension>("socketLength");
  const { socket, head } = polearmHeadForms<Dimension>(
    {
      diameter: quantity<Dimension>("diameter"),
      neckWidth: quantity<Dimension>("neckWidth"),
      socketLength,
      headLength,
      headWidth: quantity<Dimension>("headWidth"),
      headThickness: quantity<Dimension>("headThickness"),
      pointWidth: quantity<Dimension>("pointWidth"),
      bladeWidest: quantity<Dimension>("bladeWidest"),
    },
    [0, difference(headLength, socketLength)],
  );
  return [
    { part: "socket", form: socket },
    { part: "head", form: head },
  ];
}
