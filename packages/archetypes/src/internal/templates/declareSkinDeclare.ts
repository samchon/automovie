import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeSkin } from "../../templates/mechanisms/AutoMovieArchetypeSkin";

/** A web has no solid. A hanging or stretching sheet is held at its fixed ports. */
export function declareSkinDeclare<Drawn extends NonNullable<IAutoMoviePartAssembly["webs"]>[string]
  | NonNullable<IAutoMoviePartAssembly["covers"]>[string]>(
  input: AutoMovieArchetypeSkin.Input<Drawn>,
): AutoMovieArchetypeSkin.Surface<Drawn> {
  if (input.outcome === "drawn") return { contact: "none", web: input.web };
  const { leaf, along, source, fabric } = input;
  return {
    contact: "sheet",
    leaf: AutoMovieArchetypePart.leaf({ ...leaf, yields: { type: "sheet", along, source, fabric } }),
  };
}
