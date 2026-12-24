import type { AutoMovieArchetypeTarget } from "../../models/sport/field/AutoMovieArchetypeTarget";

/** Metres of the dartboard's scoring rings, over the radius of the outermost. */
const board = (radius: number): number => radius / 0.17;

/**
 * The form of each named target.
 *
 * @reference Government of Western Australia, Sports dimensions guide, Darts,
 *   https://cits.wa.gov.au/sport-and-recreation/sports-dimensions-guide/darts: a
 *   bull 12.7 mm and an outer bull 31.8 mm across, the treble and the double ring 8
 *   mm wide and 107 and 170 mm from the middle, the 20 black and at the top
 * @reference World Archery, Rulebook, Book 3, Target Archery, the 122 cm face: five
 *   colors of 12.2 cm from gold through red, blue and black to white
 */
export const TARGET_FORMS: Readonly<
  Record<AutoMovieArchetypeTarget.Kind, AutoMovieArchetypeTarget.IForm>
> = {
  dartboard: {
    name: "dartboard",
    round: true,
    sectors: 20,
    rings: [
      { to: board(0.00635), colors: ["red"] },
      { to: board(0.0159), colors: ["green"] },
      { to: board(0.099), colors: ["dark", "light"] },
      { to: board(0.107), colors: ["red", "green"] },
      { to: board(0.162), colors: ["dark", "light"] },
      { to: 1, colors: ["red", "green"] },
    ],
    surround: true,
    stand: null,
    material: "composite",
  },
  archery: {
    name: "archery target",
    round: false,
    sectors: 0,
    rings: [
      { to: 0.2, colors: ["gold"] },
      { to: 0.4, colors: ["red"] },
      { to: 0.6, colors: ["blue"] },
      { to: 0.8, colors: ["black"] },
      { to: 1, colors: ["white"] },
    ],
    surround: false,
    stand: { apart: 0.7, thick: 0.05, back: 0.6, ledge: 0.04 },
    material: "foam",
  },
};
