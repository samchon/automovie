import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeTree } from "../../models/nature/AutoMovieArchetypeTree";
import type { ITreeChoices } from "./ITreeChoices";
import { TREE_BANDS } from "./TREE_BANDS";
import { TREE_BRANCH_BANDS } from "./TREE_BRANCH_BANDS";
import { TREE_COUNT_BANDS } from "./TREE_COUNT_BANDS";
import { TREE_UNITS } from "./TREE_UNITS";
import { declareTree } from "./declareTree";

/** Draw and compile a mature white oak or an old-growth Douglas-fir. */
export function createTreeArchetype(
  params: AutoMovieArchetypeTree.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeTree.Affordance,
  AutoMovieArchetypeTree.Dimension
> {
  const branches: number = params.branches ?? 0;
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeTree.Dimension,
    ITreeChoices
  >({
    family: "tree",
    units: TREE_UNITS,
    seed,
    fixed: { ...params, branches },
    bands: TREE_COUNT_BANDS,
    choices: {
      kind: {
        value: params.kind,
        options: {
          whiteOak: { bands: TREE_BANDS.whiteOak },
          douglasFir: { bands: TREE_BANDS.douglasFir },
        },
      },
      limbs: {
        value: branches === 0 ? "bare" : "branched",
        options: { bare: {}, branched: { bands: TREE_BRANCH_BANDS } },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declareTree(dimensions.value, params.id));
}
