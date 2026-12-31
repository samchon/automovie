import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
} from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypeSketch } from "../../../primitives/shapes/AutoMovieArchetypeSketch";
import type { Measure } from "./Measure";

/** Swept kendo do plate with bevelled edge arcs. */
export function kendoDoPlateForm(size: {
  readonly half: Measure;
  readonly wrap: Measure;
  readonly pad: Measure;
  readonly plateHeight: Measure;
}): IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawing.ISweep, string> {
  const { half, wrap, pad, plateHeight } = size;
  return AutoMovieArchetypeSketch.sweep<string>({
    correspondence: "parameter",
    spine: {
      points: [
        { x: 0, y: 0, z: AutoMovieArchetypeMeasure.product([-0.5, plateHeight]) },
        { x: 0, y: 0, z: AutoMovieArchetypeMeasure.product([0.5, plateHeight]) },
      ],
      normal: { x: 1, y: 0, z: 0 },
    },
    stations: ([[0, 0], [0.05, 0], [0.055, 0.14], [0.945, 0.14], [0.95, 0], [1, 0]] as const).map(
      ([at, cut]) => {
        const arc = (within: Measure, from: number, to: number) => ({
          center: { x: 0, y: 0 },
          radii: {
            x: AutoMovieArchetypeMeasure.difference(half, AutoMovieArchetypeMeasure.product([within, pad])),
            y: AutoMovieArchetypeMeasure.difference(wrap, AutoMovieArchetypeMeasure.product([within, pad])),
          },
          from,
          to,
          segments: 8,
        });
        return {
          at,
          section: {
            type: "polygon" as const,
            points: [arc(cut, 0, 180), arc(AutoMovieArchetypeMeasure.difference(1, cut), 180, 0)],
          },
        };
      },
    ),
  });
}
