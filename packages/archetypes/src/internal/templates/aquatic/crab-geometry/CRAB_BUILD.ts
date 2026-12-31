import type { AutoMovieArchetypeCrab } from "../../../../templates/animals/AutoMovieArchetypeCrab";
import { scaled } from "../authored-measures/scaled";
import type { IJointedBuild } from "../jointed-legs/IJointedBuild";

/**
 * The shore crab's walking legs turn, each joint moved to both ends by hand, by
 * 123 degrees fore and aft and 138 up and down where the leg leaves the shell, by
 * 26 about its own length and by 123 at the knee: joints TC, CB, BM and MC of
 * Carcinus maenas in table 3 of Vidal-Gadea, Rinehart and Belanger (2008),
 * Skeletal adaptations for forwards and sideways walking in three species of
 * decapod crustaceans, Arthropod Structure & Development 37:95-108 (DOI
 * 10.1016/j.asd.2007.06.002). Three joints of the shell's side are one here, and
 * that rest lies in the middle of each range is an estimate.
 */
const LEG: readonly IJointedBuild.ILimits[] = [
  {
    flexion: { least: scaled<never>(-0.5, 138), most: scaled<never>(0.5, 138) },
    abduction: { least: scaled<never>(-0.5, 123), most: scaled<never>(0.5, 123) },
    twist: { least: scaled<never>(-0.5, 26), most: scaled<never>(0.5, 26) },
  },
  {
    flexion: { least: scaled<never>(-0.5, 123), most: scaled<never>(0.5, 123) },
    abduction: { least: 0, most: 0 },
    twist: { least: 0, most: 0 },
  },
];

/** The walking legs of the left side, front to back. */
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
 * ratio of Carcinus in section 3.2 of the same paper; every other size is an
 * estimate that an author can state over.
 */
export const CRAB_BUILD: AutoMovieArchetypeCrab.IBuild = {
  bodies: [
    {
      id: "shell",
      color: "shell",
      shape: { type: "ellipsoid", radii: [0.5, 0.13, 0.41], at: [0, 0.28, 0] },
    },
    {
      id: "Claw",
      paired: true,
      rides: "ClawJoint2",
      color: "claws",
      shape: {
        type: "ellipsoid",
        radii: [0.08, 0.06, 0.11],
        at: [0.26, 0.28, 0.655],
      },
    },
    {
      id: "ClawFinger",
      paired: true,
      rides: "ClawJoint2",
      color: "claws",
      shape: {
        type: "rod",
        radius: 0.018,
        from: [0.238, 0.28, 0.72],
        to: [0.238, 0.28, 0.85],
      },
    },
    {
      // Shut at rest along the fixed finger. How far it opens is an estimate.
      id: "ClawThumb",
      paired: true,
      rides: "ClawJoint2",
      color: "claws",
      shape: {
        type: "rod",
        radius: 0.018,
        from: [0.276, 0.28, 0.72],
        to: [0.276, 0.28, 0.85],
      },
      joint: {
        type: "hinge",
        id: "ClawJoint3",
        at: [0.276, 0.28, 0.72],
        axis: [0, 1, 0],
        along: [0, 0, 1],
        travel: 45,
        reverse: 0,
      },
    },
    {
      id: "Eye",
      paired: true,
      color: "eyes",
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
      color: "claws",
      radius: 0.035,
      points: [
        [0.3, 0.26, 0.2],
        [0.48, 0.3, 0.46],
        [0.32, 0.28, 0.58],
      ],
      bones: ["Arm", "Wrist"],
      // The paper measured no claw, so only the kind of each joint is stated.
      joints: [{}, { abduction: { least: 0, most: 0 }, twist: { least: 0, most: 0 } }],
      foot: false,
    },
    ...LEGS.map((points, index) => ({
      id: `Leg${index + 1}`,
      paired: true,
      color: "legs" as const,
      radius: 0.025,
      points,
      joints: LEG,
      foot: true,
    })),
  ],
};
