import type { AutoMovieArchetypeTree } from "../../models/nature/AutoMovieArchetypeTree";

const DEGREE: number = 180 / Math.PI;

/**
 * The wood of a tall conifer. A leading shoot bears shorter, drooping limbs the
 * nearer they stand to its tip.
 *
 * The wood begins at the crown's base, so its limbs begin there. Its width is an
 * authored share: an old fir's crown is far narrower than it is deep.
 *
 * @reference dgreenheck/ez-tree `dcf309bd86` (MIT), `src/lib/presets/pine_large.json`:
 *   the levels, its radians in degrees. The preset is a drawn conifer, not a
 *   measured one, its levels have its own unit, and it bears limbs from 0.29 of its
 *   trunk.
 */
export const TREE_FIR_WOOD: Readonly<AutoMovieArchetypeTree.IWood> = {
  seed: 44166,
  habit: "leader",
  width: 0.4,
  pull: { direction: { x: 0, y: 1, z: 0 }, strength: 0.009 * DEGREE },
  levels: [
    {
      length: 65.25,
      radius: 1.27,
      taper: 0.7,
      gnarl: 0.05 * DEGREE,
      twist: 0,
      sections: 12,
      bears: { count: 100, start: 0, angle: 129 },
    },
    {
      length: 34.85,
      radius: 0.366,
      taper: 0.7,
      gnarl: 0.08 * DEGREE,
      twist: 0,
      sections: 10,
    },
  ],
};
