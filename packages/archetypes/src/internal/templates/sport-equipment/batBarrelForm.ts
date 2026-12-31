import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
} from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypeSketch } from "../../../primitives/shapes/AutoMovieArchetypeSketch";
import type { Measure } from "./Measure";

/** Revolved baseball bat barrel with rounded tip and cupped end. */
export function batBarrelForm(size: {
  readonly length: Measure;
  readonly barrelLength: Measure;
  readonly tipLength: Measure;
  readonly thick: Measure;
  readonly tip: Measure;
}): IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawing.IRevolve, string> {
  const { length, barrelLength, tipLength, thick, tip } = size;
  const change = AutoMovieArchetypeMeasure.difference(thick, tip);
  const start = AutoMovieArchetypeMeasure.difference(length, tipLength);
  return AutoMovieArchetypeSketch.revolve<string>([
    { x: thick, y: AutoMovieArchetypeMeasure.difference(length, barrelLength) },
    { x: thick, y: start },
    ...[22.5, 45, 67.5].map((angle) => ({
      x: AutoMovieArchetypeMeasure.sum([tip, AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.cos(angle), change])]),
      y: AutoMovieArchetypeMeasure.sum([start, AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.sin(angle), tipLength])]),
    })),
    { x: tip, y: length },
    { x: AutoMovieArchetypeMeasure.product([0.8, tip]), y: length },
    { x: AutoMovieArchetypeMeasure.product([0.6, tip]), y: AutoMovieArchetypeMeasure.difference(length, AutoMovieArchetypeMeasure.product([0.3, tip])) },
    { x: 0, y: AutoMovieArchetypeMeasure.difference(length, AutoMovieArchetypeMeasure.product([0.5, tip])) },
  ]);
}
