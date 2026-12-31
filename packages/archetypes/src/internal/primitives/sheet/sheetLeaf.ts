import type { IAutoMoviePartLeaf } from "@automovie/interface";

import type { AutoMovieArchetypeSheet } from "../../../primitives/media/AutoMovieArchetypeSheet";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";

/** One limp sheet leaf with its stated outline, yield law and held pins. */
export function sheetLeaf(
  input: AutoMovieArchetypeSheet.ILooseInput,
  ports: Readonly<Record<string, IAutoMoviePartLeaf.IPort>>,
): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: {
      ...input.matter,
      shape: { type: "extrusion", outer: input.outline, depth: input.thickness },
    },
    ports,
    yields: {
      type: "sheet",
      fabric: input.fabric,
      along: input.along,
      source: input.source,
      ...(input.open !== undefined ? { open: input.open } : {}),
    },
    ...(input.drawing !== undefined ? { drawing: input.drawing } : {}),
  });
}
