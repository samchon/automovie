import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import type { AutoMovieArchetypeSkin as Local } from "../../templates/AutoMovieArchetypeSkin";

/** A web has no solid. A hanging or stretching sheet is held at its fixed ports. */
export function declareSkinDeclare<Drawn extends NonNullable<IAutoMoviePartAssembly["webs"]>[string]
  | NonNullable<IAutoMoviePartAssembly["covers"]>[string]>(
  input: Local.Input<Drawn>,
): Local.Surface<Drawn> {
  if (input.outcome === "drawn") return { contact: "none", web: input.web };
  const { leaf, along, source, fabric } = input;
  return {
    contact: "sheet",
    leaf: A.leaf({ ...leaf, yields: { type: "sheet", along, source, fabric } }),
  };
}
