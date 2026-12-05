import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { SCENIC_CONTAINER_BANDS } from "./SCENIC_CONTAINER_BANDS";
import type { CreateScenicContainerDimension } from "./CreateScenicContainerDimension";
import type { CreateScenicContainerKind } from "./CreateScenicContainerKind";

/**
 * Units used by the dimension draw.
 */
const UNITS: Readonly<
  Record<CreateScenicContainerDimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  width: "m",
  depth: "m",
  height: "m",
  mass: "kg",
};

/**
 * Illustrative sizing bands and their sources by kind.
 */
const BANDS: Readonly<
  Record<
    CreateScenicContainerKind,
    Readonly<Record<CreateScenicContainerDimension, IAutoMovieArchetypeBand>>
  >
> = SCENIC_CONTAINER_BANDS;

/**
 * The units and bands the saved scenic containers draw with. The shared
 * construction reads them here, so it does not import the dispatcher that
 * imports it.
 */
export const ScenicContainerRecipe = {
  UNITS,
  BANDS,
} as const;
