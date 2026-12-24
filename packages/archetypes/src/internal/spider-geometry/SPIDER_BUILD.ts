import type { AutoMovieArchetypeSpider } from "../../models/animals/wildlife/AutoMovieArchetypeSpider";
import type { IJointedBuild } from "../jointed-legs/IJointedBuild";

/** The legs of the left side, front to back. */
const LEGS: readonly (readonly IJointedBuild.Point[])[] = [
  [
    [0.15, 0.3, 0.34],
    [0.42, 0.72, 0.64],
    [0.7, 0, 1.02],
  ],
  [
    [0.17, 0.3, 0.25],
    [0.58, 0.72, 0.38],
    [0.98, 0, 0.56],
  ],
  [
    [0.17, 0.3, 0.15],
    [0.58, 0.7, 0.02],
    [0.98, 0, -0.18],
  ],
  [
    [0.15, 0.3, 0.06],
    [0.46, 0.74, -0.24],
    [0.76, 0, -0.74],
  ],
];

/**
 * A ground spider, in body lengths; no specimen was measured, and every value is
 * a choice that its author may replace. The abdomen turns on its stalk, the
 * hips every way and the knees as hinges, and no measured end of any of these
 * turns was found.
 */
export const SPIDER_BUILD: AutoMovieArchetypeSpider.IBuild = {
  bodies: [
    {
      id: "foreBody",
      color: "foreBody",
      shape: {
        type: "ellipsoid",
        radii: [0.19, 0.13, 0.25],
        at: [0, 0.32, 0.21],
      },
    },
    {
      id: "abdomen",
      color: "abdomen",
      shape: {
        type: "ellipsoid",
        radii: [0.22, 0.19, 0.28],
        at: [0, 0.36, -0.26],
      },
      joint: {
        type: "ball",
        id: "abdomenJoint1",
        at: [0, 0.34, 0],
        bone: [0, 0, -1],
        lateral: [1, 0, 0],
        limits: {},
      },
    },
  ],
  limbs: LEGS.map((points, index) => ({
    id: `Leg${index + 1}`,
    paired: true,
    color: "legs" as const,
    radius: 0.028,
    points,
    joints: [{}, { abduction: { least: 0, most: 0 }, twist: { least: 0, most: 0 } }],
    foot: true,
  })),
};
