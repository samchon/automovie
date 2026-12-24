import type { AutoMovieArchetypeTree } from "../../models/nature/AutoMovieArchetypeTree";

const DEGREE: number = 180 / Math.PI;

/**
 * The wood of a medium oak, at the tree's own height, radius and width. Every limb but
 * a twig is carried on at its end by one of the next kind.
 *
 * @reference dgreenheck/ez-tree `dcf309bd86` (MIT), `src/lib/presets/oak_medium.json`:
 *   the limbs, its radians in degrees and its thicker twigs brought to a radius
 *   share of 1. The preset is a drawn oak, not a measured one, and its limbs have
 *   their own unit.
 */
export const TREE_OAK_WOOD: Readonly<AutoMovieArchetypeTree.IWood> = {
  seed: 35729,
  pull: { direction: { x: 0, y: 1, z: 0 }, strength: 0.02 * DEGREE },
  first: "trunk",
  radius: 1.41,
  rounds: 4,
  limbs: {
    trunk: {
      length: 37.24,
      taper: 0.73,
      gnarl: 0,
      twist: -0.23 * DEGREE,
      sections: 8,
      sides: 7,
      bears: [
        { limb: "bough", count: 6, start: 0.49, angle: 54, radius: 0.9 },
        { limb: "bough", start: 1 },
      ],
    },
    bough: {
      length: 11.08,
      taper: 0.42,
      gnarl: 0.1 * DEGREE,
      twist: 0.42 * DEGREE,
      sections: 6,
      sides: 5,
      bears: [
        { limb: "branch", count: 4, start: 0.06, angle: 58, radius: 0.69 },
        { limb: "branch", start: 1 },
      ],
    },
    branch: {
      length: 12.39,
      taper: 0.69,
      gnarl: 0.15 * DEGREE,
      twist: 0,
      sections: 3,
      sides: 3,
      bears: [
        { limb: "twig", count: 3, start: 0.12, angle: 32 },
        { limb: "twig", start: 1 },
      ],
    },
    twig: {
      length: 7.16,
      taper: 0.75,
      gnarl: 0.09 * DEGREE,
      twist: 0,
      sections: 1,
      sides: 3,
    },
  },
};
