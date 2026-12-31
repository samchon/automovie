import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
} from "@automovie/interface";

import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import { scaled } from "../authored-measures/scaled";

/** A turned bar along its own Y that keeps its radius under the hand and narrows at both ends. */
export function turnedBar<D extends string>(
  length: IAutoMovieModelDeclaration.IExpression<D>,
  radius: IAutoMovieModelDeclaration.IExpression<D>,
): IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawing.IRevolve, D> {
  return AutoMovieArchetypeSketch.revolve<D>([
    { x: scaled(0.6, radius), y: scaled(-0.5, length) },
    { x: scaled(0.9, radius), y: scaled(-0.46, length) },
    { x: radius, y: scaled(-0.4, length) },
    { x: radius, y: scaled(0.4, length) },
    { x: scaled(0.9, radius), y: scaled(0.46, length) },
    { x: scaled(0.6, radius), y: scaled(0.5, length) },
  ]);
}
