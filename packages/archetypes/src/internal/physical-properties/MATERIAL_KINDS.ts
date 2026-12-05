import type { AutoMovieArchetypeMaterial } from "../../core/AutoMovieArchetypeMaterial";

/**
 * The admitted names, kept private so callers cannot edit the catalogue.
 */
export const MATERIAL_KINDS: readonly AutoMovieArchetypeMaterial.Kind[] =
  Object.freeze([
    "rubber",
    "wood",
    "steel",
    "leather",
    "teflon",
    "sole",
    "hoof",
    "ice",
    "concrete",
    "asphalt",
    "stone",
    "brick",
    "glass",
    "ceramic",
    "plastic",
    "paper",
    "fabric",
    "foam",
    "skin",
    "wax",
    "food",
    "aluminium",
    "lead",
    "iron",
    "composite",
    "felt",
  ]);
