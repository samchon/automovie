import type {
  IAutoMovieModelDraw,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeStorage } from "../../models/furniture/AutoMovieArchetypeStorage";
import { furnitureOptions } from "../furniture-geometry/furnitureOptions";
import { STORAGE_BANDS } from "./STORAGE_BANDS";
import { STORAGE_MODELS } from "./STORAGE_MODELS";
import { STORAGE_UNITS } from "./STORAGE_UNITS";

const OPTIONS = furnitureOptions(STORAGE_BANDS);

/** The dimensions and catalogue models of the storage family. */
export function drawStorage(
  kind: AutoMovieArchetypeStorage.Kind,
  params: Omit<AutoMovieArchetypeStorage.IParams, "kind">,
  seed: number | undefined,
): IAutoMovieModelDraw<AutoMovieArchetypeStorage.Dimension> {
  const option = (
    of: AutoMovieArchetypeStorage.Kind,
  ): IAutoMovieModelOption<AutoMovieArchetypeStorage.Dimension> => ({
    ...OPTIONS[of],
    ...(of === "filingCabinet" || of === "bookcase" ? {} : {
      choices: { model: { value: params.model, options: STORAGE_MODELS[of] } },
    }),
  });
  return {
    family: "storage",
    units: STORAGE_UNITS,
    ...(seed === undefined ? {} : { seed }),
    fixed: {
      width: params.width,
      depth: params.depth,
      height: params.height,
      mass: params.mass,
      pullHeight: params.pullHeight,
      travel: params.travel,
      legs: params.legs,
    },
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
