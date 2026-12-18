import type { IAutoMovieModelShapeGrowth } from "@automovie/interface";

const DEGREE: number = 180 / Math.PI;

/**
 * The wood of a medium oak: the levels of ez-tree's `oak_medium.json` at commit
 * `dcf309bd86` (https://github.com/dgreenheck/ez-tree), its radians in degrees
 * and its thicker twigs brought to a radius share of 1. The tree's own height,
 * radius and width replace the preset's.
 *
 * The preset is a drawn oak, not a measured one, and its levels have its own
 * unit. No Douglas-fir preset exists there, so that species keeps its crown ball.
 */
export const TREE_OAK_WOOD: Pick<
  IAutoMovieModelShapeGrowth,
  "seed" | "habit" | "levels" | "pull"
> = {
  seed: 35729,
  habit: "fork",
  pull: { direction: { x: 0, y: 1, z: 0 }, strength: 0.02 * DEGREE },
  levels: [
    {
      length: 37.24,
      radius: 1.41,
      taper: 0.73,
      gnarl: 0,
      twist: -0.23 * DEGREE,
      sections: 8,
      sides: 7,
      bears: { count: 6, start: 0.49, angle: 54 },
    },
    {
      length: 11.08,
      radius: 0.9,
      taper: 0.42,
      gnarl: -0.1 * DEGREE,
      twist: 0.42 * DEGREE,
      sections: 6,
      sides: 5,
      bears: { count: 4, start: 0.06, angle: 58 },
    },
    {
      length: 12.39,
      radius: 0.69,
      taper: 0.69,
      gnarl: -0.15 * DEGREE,
      twist: 0,
      sections: 3,
      sides: 3,
      bears: { count: 3, start: 0.12, angle: 32 },
    },
    {
      length: 7.16,
      radius: 1,
      taper: 0.75,
      gnarl: 0.09 * DEGREE,
      twist: 0,
      sections: 1,
      sides: 3,
    },
  ],
};
