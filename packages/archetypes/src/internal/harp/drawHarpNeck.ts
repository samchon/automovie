import type { IAutoMovieModelDeclaration, IAutoMovieModelDrawing } from "@automovie/interface";

import type { AutoMovieArchetypeHarp } from "../../models/music/AutoMovieArchetypeHarp";
import { extrudedForm } from "../detail-forms/extrudedForm";

/** The curved neck with its bends smoothed and its edges rounded over. */
export function drawHarpNeck(
  { parts }: IAutoMovieModelDeclaration<AutoMovieArchetypeHarp.Affordance, AutoMovieArchetypeHarp.Dimension>,
): IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, AutoMovieArchetypeHarp.Dimension>[] {
  const neck = parts.find(({ id }) => id === "neck")!;
  if (neck.shape.type !== "extrusion") return [];
  // The outline runs along the upper edge and back along the lower one.
  const bends: number = neck.shape.outer.length / 2;
  const form = extrudedForm(
    neck,
    neck.shape.outer.map((_, index) => [0, index < bends ? -1 : 1] as const),
    { dimension: "neckWidth" },
    [[0, 0.16], [0.05, 0.07], [0.16, 0], [0.84, 0], [0.95, 0.07], [1, 0.16]],
    0.3,
  );
  return form === undefined ? [] : [{ part: "neck", form }];
}
