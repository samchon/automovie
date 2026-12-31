import type { SOUND_ABSORPTION_SURFACES } from "./SOUND_ABSORPTION_SURFACES";

/**
 * The measured surface that stands for each material the compiler knows by name
 * when no more is known of how it is built, or `null` where no source gives one.
 *
 * A wall, a floor or a curtain that is built otherwise names its own surface. A
 * fabric is taken as cotton cloth in folds, rubber as a sheet on concrete,
 * asphalt as tiles on concrete, brick as painted brickwork, and wood as a solid
 * door. People and seats have rows of their own in `SURFACES`.
 *
 * The source measured no metal, plastic, leather, paper or foam, so these have
 * `null`.
 */
export const SOUND_ABSORPTION_MATERIALS: Readonly<
  Record<string, keyof typeof SOUND_ABSORPTION_SURFACES | null>
> = {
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
