import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
} from "@automovie/interface";

import { quantity } from "../authored-measures/quantity";
import type { GroomingPropDrawDimension } from "./GroomingPropDrawDimension";
import { bulletForm } from "./bulletForm";

type Dimension = GroomingPropDrawDimension;

/** The bullet of a lipstick with its slanted end. */
export function drawBullet(): readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, Dimension>[] {
  return [
    {
      part: "bullet",
      form: bulletForm(quantity("exposure")),
    },
  ];
}
