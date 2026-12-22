import { HUMAN_HAIR_SWATCHES } from "../internal/hair-material/HUMAN_HAIR_SWATCHES";

/**
 * Appearance categories shared by scalp hair, brows and lashes.
 *
 * Each appearance record chooses its own color. Use the string label as that
 * record's `color`.
 */
export namespace AutoMovieHumanHairColor {
  /** The sRGB hex color hair of each category is drawn in, before its light. */
  export const SWATCHES: Readonly<
    Record<import("@automovie/interface").AutoMovieHumanHairColor, string>
  > = HUMAN_HAIR_SWATCHES;
  /** The black hair color category. */
  export const Black: "black" =
    "black" satisfies import("@automovie/interface").AutoMovieHumanHairColor;
  /** The dark brown hair color category. */
  export const DarkBrown: "darkBrown" =
    "darkBrown" satisfies import("@automovie/interface").AutoMovieHumanHairColor;
  /** The unqualified brown hair color category. */
  export const Brown: "brown" =
    "brown" satisfies import("@automovie/interface").AutoMovieHumanHairColor;
  /** The light brown hair color category. */
  export const LightBrown: "lightBrown" =
    "lightBrown" satisfies import("@automovie/interface").AutoMovieHumanHairColor;
  /** The blond hair color category. */
  export const Blond: "blond" =
    "blond" satisfies import("@automovie/interface").AutoMovieHumanHairColor;
  /** The auburn hair color category. */
  export const Auburn: "auburn" =
    "auburn" satisfies import("@automovie/interface").AutoMovieHumanHairColor;
  /** The red hair color category. */
  export const Red: "red" =
    "red" satisfies import("@automovie/interface").AutoMovieHumanHairColor;
  /** The gray hair color category. */
  export const Gray: "gray" =
    "gray" satisfies import("@automovie/interface").AutoMovieHumanHairColor;
  /** The white hair color category. */
  export const White: "white" =
    "white" satisfies import("@automovie/interface").AutoMovieHumanHairColor;
}
