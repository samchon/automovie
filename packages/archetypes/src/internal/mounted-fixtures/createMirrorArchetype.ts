import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieModelOption } from "@automovie/interface";

import type { AutoMovieArchetypeMirror } from "../../models/architecture/interior/AutoMovieArchetypeMirror";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { IMirrorChoices } from "./IMirrorChoices";
import { MIRROR_BANDS } from "./MIRROR_BANDS";
import { MIRROR_SIZES } from "./MIRROR_SIZES";
import { MIRROR_UNITS } from "./MIRROR_UNITS";
import { declareMirror } from "./declareMirror";

/** Draw and compile a wall mirror or a standing one. */
export function createMirrorArchetype(
  params: AutoMovieArchetypeMirror.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeMirror.Affordance,
  AutoMovieArchetypeMirror.Dimension
> {
  const option = (
    kind: AutoMovieArchetypeMirror.Kind,
  ): IAutoMovieModelOption<AutoMovieArchetypeMirror.Dimension> => ({
    bands: MIRROR_BANDS[kind],
    choices: {
      size: {
        value: params.size,
        options: Object.fromEntries(
          Object.entries<
            Readonly<
              Partial<Record<AutoMovieArchetypeMirror.Dimension, number>>
            >
          >(MIRROR_SIZES[kind] ?? {}).map(([size, figures]) => [
            size,
            { figures },
          ]),
        ),
      },
    },
  });
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeMirror.Dimension,
    IMirrorChoices
  >({
    family: "mirror",
    units: MIRROR_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind,
        options: { wall: option("wall"), cheval: option("cheval") },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declareMirror(dimensions.value, params.id));
}
