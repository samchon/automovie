import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { SCENIC_CONTAINER_BANDS } from "../../props/constants/SCENIC_CONTAINER_BANDS";
import type { Dimension, Kind } from "./createScenicContainer";

/*
 * The units and bands the saved scenic containers draw with. The shared
 * construction reads them here, so it does not import the dispatcher that
 * imports it.
 */
/*
 * Units used by the dimension draw.
 */
const UNITS: Readonly<
  Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  width: "m",
  depth: "m",
  height: "m",
  mass: "kg",
};

/*
 * Illustrative sizing bands and their sources by kind.
 */
const BANDS: Readonly<
  Record<
    Kind,
    Readonly<Record<Dimension, IAutoMovieArchetypeBand>>
  >
> = SCENIC_CONTAINER_BANDS;

export const ScenicContainerRecipe = {
  UNITS,
  BANDS,
} as const;
