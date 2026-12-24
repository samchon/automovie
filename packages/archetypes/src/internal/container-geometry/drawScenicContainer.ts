import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeScenicContainer } from "../../models/props/container/AutoMovieArchetypeScenicContainer";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { SCENIC_CONTAINER_BANDS } from "./SCENIC_CONTAINER_BANDS";
import { SCENIC_CONTAINER_UNITS } from "./SCENIC_CONTAINER_UNITS";

/**
 * The dimensions of one scenic container: the author's, or for a crate those of
 * the published one unless its `sizes` are a specimen's.
 */
export function drawScenicContainer(
  kind: AutoMovieArchetypeScenicContainer.Kind,
  params: AutoMovieArchetypeScenicContainer.IBase & {
    sizes?: "published" | "specimen";
  },
  seed: number | undefined,
): IAutoMovieModelDraw<AutoMovieArchetypeScenicContainer.Dimension> {
  return {
    family: "scenicContainer",
    units: SCENIC_CONTAINER_UNITS,
    seed,
    fixed: params,
    // An article with cited sizes is bounded by them.
    limits: Object.keys(SCENIC_CONTAINER_BANDS[kind]).length > 0
      ? undefined
      : {
          width: length,
          height: length,
          depth: length,
          mass: {
            required: true,
            minimum: 0,
            maximum: null,
            open: "minimum",
            unit: "kg",
            source: "Positive empty mass supplied by the author",
          },
        },
    choices: {
      kind: {
        value: kind,
        options: {
          coilBasket: { bands: SCENIC_CONTAINER_BANDS.coilBasket },
          woodenFishBasket: { bands: SCENIC_CONTAINER_BANDS.woodenFishBasket },
          plankCoffer: { bands: SCENIC_CONTAINER_BANDS.plankCoffer },
          moldedCrate: {
            choices: {
              sizes: specimenChoice(
                params.sizes,
                SCENIC_CONTAINER_BANDS.moldedCrate,
                SCENIC_CONTAINER_UNITS,
              ),
            },
          },
          cargoPod: { bands: SCENIC_CONTAINER_BANDS.cargoPod },
        },
      },
    },
  };
}

/** The silhouette references supply no measured size ranges. */
const length = {
  required: true,
  minimum: 0,
  maximum: null,
  open: "minimum",
  unit: "m",
  source: "Positive outside length supplied by the author",
} as const;
