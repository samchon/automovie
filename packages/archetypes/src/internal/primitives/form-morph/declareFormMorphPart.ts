import type { IAutoMoviePartLeaf } from "@automovie/interface";

import type { AutoMovieArchetypeFormMorph } from "../../../primitives/media/AutoMovieArchetypeFormMorph";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";

type Form = NonNullable<IAutoMoviePartLeaf["form"]>;

/** A leaf carrying the stated form rows and optional physical-follow law. */
export function declareFormMorphPart(input: AutoMovieArchetypeFormMorph.IInput): IAutoMoviePartLeaf {
  const form: Form = input.follows === undefined
    ? { control: input.control, rows: input.rows }
    : { control: input.control, rows: input.rows, follows: input.follows };
  return AutoMovieArchetypePart.leaf({ ...input.part, form });
}
