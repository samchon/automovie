import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { CreateScenicContainerKind } from "./CreateScenicContainerKind";
import type { CreateScenicContainerDimension } from "./CreateScenicContainerDimension";
import { SCENIC_CONTAINER_COFFER_SOURCE } from "./SCENIC_CONTAINER_COFFER_SOURCE";
import { SCENIC_CONTAINER_COIL_SOURCE } from "./SCENIC_CONTAINER_COIL_SOURCE";
import { SCENIC_CONTAINER_CRATE_SOURCE } from "./SCENIC_CONTAINER_CRATE_SOURCE";
import { SCENIC_CONTAINER_MASS_SOURCE } from "./SCENIC_CONTAINER_MASS_SOURCE";
import { SCENIC_CONTAINER_POD_SOURCE } from "./SCENIC_CONTAINER_POD_SOURCE";
import { SCENIC_CONTAINER_WILLOW_SOURCE } from "./SCENIC_CONTAINER_WILLOW_SOURCE";

/**
 * All scenic container dimensions by kind. Historical entries cite the
 * silhouette references and mark each sizing band provisional. The cargo pod
 * ranges describe a fictional design. All mass bands are estimated prop masses
 * in kilograms.
 */
export const SCENIC_CONTAINER_BANDS: Readonly<
  Record<
    CreateScenicContainerKind,
    Readonly<Record<CreateScenicContainerDimension, IAutoMovieArchetypeBand>>
  >
> = {
  coilBasket: {
    width: AutoMovieArchetypeBand.metres(
      0.24,
      0.4,
      SCENIC_CONTAINER_COIL_SOURCE,
      true,
    ),
    depth: AutoMovieArchetypeBand.metres(
      0.24,
      0.4,
      SCENIC_CONTAINER_COIL_SOURCE,
      true,
    ),
    height: AutoMovieArchetypeBand.metres(
      0.15,
      0.27,
      SCENIC_CONTAINER_COIL_SOURCE,
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.25,
      0.7,
      SCENIC_CONTAINER_MASS_SOURCE,
      true,
    ),
  },
  woodenFishBasket: {
    width: AutoMovieArchetypeBand.metres(
      0.4,
      0.62,
      SCENIC_CONTAINER_WILLOW_SOURCE,
      true,
    ),
    depth: AutoMovieArchetypeBand.metres(
      0.31,
      0.48,
      SCENIC_CONTAINER_WILLOW_SOURCE,
      true,
    ),
    height: AutoMovieArchetypeBand.metres(
      0.35,
      0.56,
      SCENIC_CONTAINER_WILLOW_SOURCE,
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.7,
      2.3,
      SCENIC_CONTAINER_MASS_SOURCE,
      true,
    ),
  },
  plankCoffer: {
    width: AutoMovieArchetypeBand.metres(
      0.58,
      0.94,
      SCENIC_CONTAINER_COFFER_SOURCE,
      true,
    ),
    depth: AutoMovieArchetypeBand.metres(
      0.33,
      0.53,
      SCENIC_CONTAINER_COFFER_SOURCE,
      true,
    ),
    height: AutoMovieArchetypeBand.metres(
      0.32,
      0.54,
      SCENIC_CONTAINER_COFFER_SOURCE,
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      6,
      14,
      SCENIC_CONTAINER_MASS_SOURCE,
      true,
    ),
  },
  moldedCrate: {
    width: AutoMovieArchetypeBand.metres(
      0.31,
      0.39,
      SCENIC_CONTAINER_CRATE_SOURCE,
      true,
    ),
    depth: AutoMovieArchetypeBand.metres(
      0.31,
      0.39,
      SCENIC_CONTAINER_CRATE_SOURCE,
      true,
    ),
    height: AutoMovieArchetypeBand.metres(
      0.25,
      0.31,
      SCENIC_CONTAINER_CRATE_SOURCE,
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.65,
      1.4,
      SCENIC_CONTAINER_MASS_SOURCE,
      true,
    ),
  },
  cargoPod: {
    width: AutoMovieArchetypeBand.metres(
      0.68,
      1.14,
      SCENIC_CONTAINER_POD_SOURCE,
      true,
    ),
    depth: AutoMovieArchetypeBand.metres(
      0.44,
      0.76,
      SCENIC_CONTAINER_POD_SOURCE,
      true,
    ),
    height: AutoMovieArchetypeBand.metres(
      0.42,
      0.7,
      SCENIC_CONTAINER_POD_SOURCE,
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      8,
      20,
      SCENIC_CONTAINER_MASS_SOURCE,
      true,
    ),
  },
};
