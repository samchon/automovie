import type { AutoMovieHumanHairColor } from "@automovie/interface";

/**
 * Colour of the inside of a hair of each named colour, sRGB.
 *
 * The surface of a hair adds its own colourless light to it. A colour measured on a bundle
 * already holds that light and would turn grey under a second one, so these belong to the
 * surface of `humanHairMaterial`, from the same source.
 *
 * Light brown hair has half the pigment of brown and half that of blond hair, so it is the
 * geometric mean of the two in linear light. Gray is the linear mean of its white and dark brown
 * hairs at the white share of `resolveHumanHairPigment`.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the eight colours that it offers
 *   for its hair, of which seven are named here
 */
export const HUMAN_HAIR_SWATCHES: Readonly<Record<AutoMovieHumanHairColor, string>> = Object.freeze(
  {
    black: "#161618",
    darkBrown: "#352729",
    brown: "#583c35",
    lightBrown: "#88624b",
    blond: "#ce9c67",
    auburn: "#7b4731",
    red: "#975b3d",
    gray: "#84807c",
    white: "#d3d1ca",
  },
);
