import type { AutoMovieArchetypeFrog } from "../../models/animals/wildlife/AutoMovieArchetypeFrog";
import type { IJointedBuild } from "../jointed-legs/IJointedBuild";

/** A joint that only flexes. */
const PIN: IJointedBuild.ILimits = {
  abduction: { least: 0, most: 0 },
  twist: { least: 0, most: 0 },
};

/**
 * A sitting frog, in snout-to-vent lengths; no specimen was measured, and every
 * value is a choice that its author may replace. Its hip turns about three
 * axes, its knee flexes and lets the shank turn about its own length, and its
 * ankle is a pin, the least a jumping frog needs in Kargo, Nelson and Rome
 * (2002), Jumping in frogs: assessing the design of the skeletal system by
 * anatomically realistic modeling and forward dynamic simulation, J. Exp. Biol.
 * 205:1683-1702. How far each turns was not found.
 */
export const FROG_BUILD: AutoMovieArchetypeFrog.IBuild = {
  root: "trunk",
  bodies: [
    {
      id: "trunk",
      color: "skin",
      shape: {
        type: "ellipsoid",
        radii: [0.22, 0.17, 0.4],
        at: [0, 0.32, -0.05],
      },
    },
    {
      id: "head",
      color: "skin",
      shape: {
        type: "ellipsoid",
        radii: [0.19, 0.12, 0.2],
        at: [0, 0.4, 0.35],
      },
    },
    {
      id: "Eye",
      paired: true,
      color: "eyes",
      shape: {
        type: "ellipsoid",
        radii: [0.045, 0.045, 0.045],
        at: [0.11, 0.49, 0.34],
      },
    },
  ],
  limbs: [
    {
      id: "Hind",
      paired: true,
      color: "skin",
      radius: 0.04,
      points: [
        [0.15, 0.28, -0.32],
        [0.4, 0.26, 0.04],
        [0.3, 0.06, -0.34],
        [0.46, 0, 0.02],
      ],
      joints: [{}, { abduction: { least: 0, most: 0 } }, PIN],
      foot: true,
    },
    {
      id: "Fore",
      paired: true,
      color: "skin",
      radius: 0.04,
      points: [
        [0.15, 0.28, 0.14],
        [0.29, 0.18, 0.06],
        [0.25, 0, 0.22],
      ],
      joints: [{}, PIN],
      foot: true,
    },
  ],
};
