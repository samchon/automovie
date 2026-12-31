import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
} from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypeSketch } from "../../../primitives/shapes/AutoMovieArchetypeSketch";
import type { Measure } from "./Measure";

/** Revolved discus body with inlaid side plates and rim undercut. */
export function discusBodyForm(size: {
  readonly flat: Measure;
  readonly seat: Measure;
  readonly thickness: Measure;
  readonly under: Measure;
  readonly over: Measure;
}): IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawing.IRevolve, string> {
  const { flat, seat, thickness, under, over } = size;
  return AutoMovieArchetypeSketch.revolve<string>([
    { x: 0, y: AutoMovieArchetypeMeasure.product([0.04, thickness]) },
    { x: AutoMovieArchetypeMeasure.product([0.7, flat]), y: AutoMovieArchetypeMeasure.product([0.04, thickness]) },
    { x: AutoMovieArchetypeMeasure.product([0.74, flat]), y: 0 },
    { x: flat, y: 0 },
    { x: AutoMovieArchetypeMeasure.product([0.996, seat]), y: under },
    { x: AutoMovieArchetypeMeasure.product([0.996, seat]), y: over },
    { x: flat, y: thickness },
    { x: AutoMovieArchetypeMeasure.product([0.74, flat]), y: thickness },
    { x: AutoMovieArchetypeMeasure.product([0.7, flat]), y: AutoMovieArchetypeMeasure.product([0.96, thickness]) },
    { x: 0, y: AutoMovieArchetypeMeasure.product([0.96, thickness]) },
  ]);
}
