import type {
  IAutoMovieModelDraw,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeStorage } from "../../models/furniture/AutoMovieArchetypeStorage";
import { STORAGE_BANDS } from "./STORAGE_BANDS";
import { STORAGE_MODELS } from "./STORAGE_MODELS";
import { STORAGE_UNITS } from "./STORAGE_UNITS";

/** The dimensions and catalogue models of the storage family. */
export function drawStorage(
  kind: AutoMovieArchetypeStorage.Kind,
  params: Omit<AutoMovieArchetypeStorage.IParams, "kind">,
  seed: number | undefined,
): IAutoMovieModelDraw<
  AutoMovieArchetypeStorage.Dimension,
  {
    kind: AutoMovieArchetypeStorage.Kind;
    model?: AutoMovieArchetypeStorage.Model;
  }
> {
  const option = (
    of: AutoMovieArchetypeStorage.Kind,
  ): IAutoMovieModelOption<AutoMovieArchetypeStorage.Dimension> => ({
    bands: STORAGE_BANDS[of],
    choices: { model: { value: params.model, options: STORAGE_MODELS[of] } },
  });
  return {
    family: "storage",
    units: STORAGE_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: kind,
        options: {
          wardrobe: option("wardrobe"),
          chest: option("chest"),
          filingCabinet: option("filingCabinet"),
          locker: option("locker"),
          bookcase: option("bookcase"),
        },
      },
    },
  };
}
