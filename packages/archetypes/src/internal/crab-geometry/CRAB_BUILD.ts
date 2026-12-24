import type { AutoMovieArchetypeCrab } from "../../models/animals/aquatic/AutoMovieArchetypeCrab";
import type { IJointedBuild } from "../jointed-legs/IJointedBuild";

const ORANGE: string = "#a8512f";
const DARK: string = "#5d2a1a";

/**
 * The shore crab's walking legs turn, each joint moved to both ends by hand, by
 * 123 degrees fore and aft and 138 up and down where the leg leaves the shell, by
 * 26 about its own length and by 123 at the knee: joints TC, CB, BM and MC of
 * Carcinus maenas in table 3 of Vidal-Gadea, Rinehart and Belanger (2008),
 * Skeletal adaptations for forwards and sideways walking in three species of
 * decapod crustaceans, Arthropod Structure & Development 37:95-108 (DOI
 * 10.1016/j.asd.2007.06.002). Three joints of the shell's side are one here, and
 * where rest lies within each range is authored: in its middle.
 */
const LEG: readonly IJointedBuild.ILimits[] = [
  {
    flexion: { min: -138 / 2, max: 138 / 2 },
    abduction: { min: -123 / 2, max: 123 / 2 },
    twist: { min: -26 / 2, max: 26 / 2 },
  },
  {
    flexion: { min: -123 / 2, max: 123 / 2 },
    abduction: { min: 0, max: 0 },
    twist: { min: 0, max: 0 },
  },
];

/** The walking legs of the left side, front to back; authored. */
const LEGS: readonly (readonly IJointedBuild.Point[])[] = [
  [
    [0.36, 0.24, 0.16],
    [0.68, 0.42, 0.3],
    [0.92, 0, 0.46],
  ],
  [
    [0.38, 0.24, 0.06],
    [0.76, 0.44, 0.12],
    [1.04, 0, 0.2],
  ],
  [
    [0.38, 0.24, -0.05],
    [0.76, 0.44, -0.14],
    [1.04, 0, -0.26],
  ],
  [
    [0.34, 0.24, -0.15],
    [0.64, 0.4, -0.34],
    [0.86, 0, -0.56],
  ],
];

/**
 * A shore crab, in shell widths. Its shell is 0.82 as long as it is wide, the
 * ratio of Carcinus in section 3.2 of the same paper; every other size is
 * authored.
 */
export const CRAB_BUILD: AutoMovieArchetypeCrab.IBuild = {
  bodies: [
    {
      id: "shell",
      color: ORANGE,
      shape: { type: "ellipsoid", radii: [0.5, 0.13, 0.41], at: [0, 0.28, 0] },
    },
    {
      id: "Claw",
      paired: true,
      rides: "ClawJoint2",
      color: ORANGE,
      shape: {
        type: "ellipsoid",
        radii: [0.08, 0.06, 0.17],
        at: [0.26, 0.28, 0.7],
      },
    },
    {
      id: "Eye",
      paired: true,
      color: DARK,
      shape: {
        type: "ellipsoid",
        radii: [0.025, 0.025, 0.025],
        at: [0.1, 0.345, 0.375],
      },
    },
  ],
  limbs: [
    {
      id: "Claw",
      paired: true,
      color: ORANGE,
      radius: 0.035,
      points: [
        [0.3, 0.26, 0.2],
        [0.48, 0.3, 0.46],
        [0.32, 0.28, 0.58],
      ],
      bones: ["Arm", "Wrist"],
      // The paper measured no claw, so only the kind of each joint is stated.
      joints: [{}, { abduction: { min: 0, max: 0 }, twist: { min: 0, max: 0 } }],
      foot: false,
    },
    ...LEGS.map((points, index) => ({
      id: `Leg${index + 1}`,
      paired: true,
      color: ORANGE,
      radius: 0.025,
      points,
      joints: LEG,
      foot: true,
    })),
  ],
};
