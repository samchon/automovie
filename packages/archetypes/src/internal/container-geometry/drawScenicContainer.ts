import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeScenicContainer } from "../../models/props/container/AutoMovieArchetypeScenicContainer";
import { SCENIC_CONTAINER_BANDS } from "./SCENIC_CONTAINER_BANDS";
import { SCENIC_CONTAINER_UNITS } from "./SCENIC_CONTAINER_UNITS";

/** The dimensions of one scenic container. */
export function drawScenicContainer(
  kind: AutoMovieArchetypeScenicContainer.Kind,
  params: Omit<AutoMovieArchetypeScenicContainer.IParams, "kind">,
  seed: number | undefined,
): IAutoMovieModelDraw<
  AutoMovieArchetypeScenicContainer.Dimension,
  { kind: AutoMovieArchetypeScenicContainer.Kind }
> {
  return {
    family: "scenicContainer",
    units: SCENIC_CONTAINER_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: kind,
        options: {
          coilBasket: { bands: SCENIC_CONTAINER_BANDS.coilBasket },
          woodenFishBasket: { bands: SCENIC_CONTAINER_BANDS.woodenFishBasket },
          plankCoffer: { bands: SCENIC_CONTAINER_BANDS.plankCoffer },
          moldedCrate: { bands: SCENIC_CONTAINER_BANDS.moldedCrate },
          cargoPod: { bands: SCENIC_CONTAINER_BANDS.cargoPod },
        },
      },
    },
  };
}
