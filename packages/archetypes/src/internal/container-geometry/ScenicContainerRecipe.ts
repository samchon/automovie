import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { SCENIC_CONTAINER_BANDS } from "../../props/constants/SCENIC_CONTAINER_BANDS";
import type { createScenicContainer } from "./createScenicContainer";

/*
 * The units and bands the saved scenic containers draw with. The shared
 * construction reads them here, so it does not import the dispatcher that
 * imports it.
 */
export namespace ScenicContainerRecipe {
  /*
   * Units used by the dimension draw.
   */
  export const UNITS: Readonly<
    Record<createScenicContainer.Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    width: "m",
    depth: "m",
    height: "m",
    mass: "kg",
  };

  /*
   * Illustrative sizing bands and their sources by kind.
   */
  export const BANDS: Readonly<
    Record<
      createScenicContainer.Kind,
      Readonly<Record<createScenicContainer.Dimension, IAutoMovieArchetypeBand>>
    >
  > = SCENIC_CONTAINER_BANDS;
}
