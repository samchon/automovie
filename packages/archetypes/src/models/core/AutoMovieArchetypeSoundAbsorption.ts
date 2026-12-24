import type { IAutoMovieSoundAbsorption } from "@automovie/interface";

import { SOUND_ABSORPTION_SURFACES } from "../../internal/surface-acoustics/SOUND_ABSORPTION_SURFACES";

/** How much sound the surfaces of a room take in, band by band. */
export namespace AutoMovieArchetypeSoundAbsorption {
  /** A surface that was measured, named by how it is built. */
  export type Surface = keyof typeof SOUND_ABSORPTION_SURFACES;

  /**
   * Every measured surface with its share for each octave band from 125 Hz to
   * 4 or 8 kHz.
   */
  export const SURFACES: Readonly<Record<Surface, IAutoMovieSoundAbsorption>> =
    SOUND_ABSORPTION_SURFACES;

  /**
   * The measured surface that stands for each material the compiler knows by name
   * when no more is known of how it is built, or `null` where none was measured.
   *
   * A wall, a floor or a curtain that is built otherwise names its own surface. A
   * fabric is taken as cotton cloth in folds, rubber as a sheet on concrete,
   * asphalt as tiles on concrete, brick as painted brickwork, and wood as a solid
   * door. People and seats have rows of their own in {@link SURFACES}.
   *
   * @todo Metals, plastics, leather, paper and foam need published figures. The
   *   source measured none of them.
   */
  export const MATERIALS: Readonly<Record<string, Surface | null>> = {
    wood: "woodenDoor",
    concrete: "unpaintedConcrete",
    stone: "limestoneWall",
    brick: "brickworkPainted",
    ceramic: "ceramicTiles",
    glass: "glassPane",
    asphalt: "linoleumOnConcrete",
    rubber: "carpetRubber",
    fabric: "clothCottonFolded",
    felt: "needleFelt",
    steel: null,
    iron: null,
    aluminium: null,
    lead: null,
    plastic: null,
    teflon: null,
    leather: null,
    paper: null,
    foam: null,
    sole: null,
    hoof: null,
    ice: null,
    skin: null,
    wax: null,
    food: null,
    composite: null,
  };
}
