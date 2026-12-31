import type { AutoMovieArchetypeTree } from "../../../templates/nature/AutoMovieArchetypeTree";

const DEGREE: number = 180 / Math.PI;

/**
 * The wood of a tall conifer. A leading shoot bears shorter, drooping limbs the
 * nearer they stand to its tip.
 *
 * The wood begins at the crown's base, so its limbs begin there. Its width is
 * an estimated share: an old fir's crown is far narrower than it is deep.
 *
 * @reference [ez-tree](https://github.com/dgreenheck/ez-tree): the limbs of its large pine,
 *   its radians in degrees. The preset is a drawn conifer, not a measured one, its limbs
 *   have their own unit, and it bears them from 0.29 of its trunk
 */
export const TREE_FIR_WOOD: Readonly<AutoMovieArchetypeTree.IWood> = {
  seed: 44166,
  width: 0.4,
  pull: { direction: { x: 0, y: 1, z: 0 }, strength: 0.009 * DEGREE },
  first: "trunk",
  radius: 1.27,
  rounds: 2,
  limbs: {
    trunk: {
      length: 65.25,
      taper: 1,
      gnarl: 0.05 * DEGREE,
      twist: 0,
      sections: 12,
      bears: [
        { limb: "branch", count: 100, angle: 129, radius: 0.366, shorter: 1 },
      ],
    },
    branch: {
      length: 34.85,
      taper: 1,
      gnarl: 0.08 * DEGREE,
      twist: 0,
      sections: 10,
    },
  },
};
