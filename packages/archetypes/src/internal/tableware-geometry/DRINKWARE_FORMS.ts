import type { AutoMovieArchetypeDrinkware } from "../../models/props/container/AutoMovieArchetypeDrinkware";

/** A glazed vessel with a loop, served below its rim. */
const CERAMIC = {
  handle: true,
  stem: false,
  material: "ceramic",
  acoustic: "stone",
  opacity: 1,
  full: 0.8,
} as const;

/** Clear drinking glass, a pale blue in the picture. */
const CLEAR = {
  handle: false,
  material: "glass",
  acoustic: "glass",
  color: "#a9c8d8",
  opacity: 0.4,
} as const;

/** A bottle, full to its neck. */
const BOTTLE = {
  outline: "shoulder",
  handle: false,
  stem: false,
  material: "glass",
  acoustic: "glass",
  full: 1,
} as const;

/**
 * The parts, the matter and the look of each vessel that has a name. The colours
 * tell the bottles apart on a still: brown glass for beer, a clear pale blue for
 * water, dark green glass for wine. An open vessel is served below its rim and a
 * wine glass about to its widest place. The looks and the levels are estimates.
 */
export const DRINKWARE_FORMS: Readonly<
  Record<AutoMovieArchetypeDrinkware.Kind, AutoMovieArchetypeDrinkware.IForm>
> = {
  mug: {
    ...CERAMIC,
    name: "mug",
    outline: "straight",
    color: "#e8e4da",
    drinkColor: "#4a2c1a",
  },
  cup: {
    ...CERAMIC,
    name: "cup",
    outline: "opening",
    color: "#f4f2ec",
    drinkColor: "#a8642b",
  },
  glass: {
    ...CLEAR,
    name: "drinking glass",
    outline: "straight",
    stem: false,
    drinkColor: "#d5e8ef",
    full: 0.8,
  },
  wineGlass: {
    ...CLEAR,
    name: "wine glass",
    outline: "belly",
    stem: true,
    drinkColor: "#5c1229",
    full: 0.45,
  },
  beerBottle: {
    ...BOTTLE,
    name: "beer bottle",
    color: "#6b3f1d",
    opacity: 0.75,
    drinkColor: "#d79a2e",
  },
  waterBottle: {
    ...BOTTLE,
    name: "water bottle",
    material: "plastic",
    acoustic: "plastic",
    color: "#cdeaf8",
    opacity: 0.45,
    drinkColor: "#d5e8ef",
  },
  wineBottle: {
    ...BOTTLE,
    name: "wine bottle",
    color: "#1f4d2b",
    opacity: 0.8,
    drinkColor: "#5c1229",
  },
};
