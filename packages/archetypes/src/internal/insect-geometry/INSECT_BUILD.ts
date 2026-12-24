import type { AutoMovieArchetypeInsect } from "../../models/animals/wildlife/AutoMovieArchetypeInsect";
import type { IJointedBuild } from "../jointed-legs/IJointedBuild";

/** The legs of the left side, front to back. */
const LEGS: readonly (readonly IJointedBuild.Point[])[] = [
  [
    [0.06, 0.17, 0.23],
    [0.22, 0.27, 0.305],
    [0.32, 0, 0.38],
  ],
  [
    [0.06, 0.17, 0.16],
    [0.22, 0.27, 0.17],
    [0.32, 0, 0.18],
  ],
  [
    [0.06, 0.17, 0.09],
    [0.22, 0.27, -0.025],
    [0.32, 0, -0.14],
  ],
];

/**
 * A worker honey bee's silhouette, in body lengths, with the wings above the back
 * so that they fold clear of it. No specimen was measured, and every value is a
 * choice that its author may replace. No measured end of a leg joint's
 * turn was found.
 */
export const INSECT_BUILD: AutoMovieArchetypeInsect.IBuild = {
  bodies: [
    {
      id: "head",
      color: "body",
      shape: { type: "ellipsoid", radii: [0.13, 0.13, 0.13], at: [0, 0.27, 0.37] },
    },
    {
      id: "thorax",
      color: "body",
      shape: { type: "ellipsoid", radii: [0.16, 0.16, 0.16], at: [0, 0.27, 0.16] },
    },
    {
      id: "abdomen",
      color: "abdomen",
      shape: {
        type: "turned",
        at: [0, 0.27, 0],
        profile: [
          [0, -0.5],
          [0.03, -0.5],
          [0.16, -0.18],
          [0.11, 0.02],
          [0, 0.02],
        ],
      },
    },
    {
      id: "Antenna",
      paired: true,
      color: "limbs",
      shape: {
        type: "rod",
        radius: 0.008,
        from: [0.04, 0.31, 0.435],
        to: [0.12, 0.52, 0.62],
      },
    },
    {
      // The scale over a wing's root, up to the wing's underside.
      id: "Tegula",
      paired: true,
      color: "body",
      shape: {
        type: "ellipsoid",
        radii: [0.018, 0.0215, 0.018],
        at: [0.08, 0.4165, 0.2],
      },
    },
  ],
  limbs: LEGS.map((points, index) => ({
    id: `Leg${index + 1}`,
    paired: true,
    color: "limbs" as const,
    radius: 0.012,
    points,
    joints: [{}, { abduction: { least: 0, most: 0 }, twist: { least: 0, most: 0 } }],
    foot: true,
  })),
  wings: [
    {
      id: "Wing",
      root: [0.08, 0.44, 0.2],
      blades: [
        {
          id: "Forewing",
          outline: [
            [0, 0.012],
            [0.2, 0.055],
            [0.75, 0.011],
            [0.675, -0.079],
            [0.2, -0.11],
            [0, -0.012],
          ],
        },
        {
          id: "Hindwing",
          outline: [
            [0, -0.014],
            [0.2, -0.11],
            [0.525, -0.119],
            [0.4725, -0.23],
            [0.2, -0.23],
          ],
        },
      ],
      thickness: 0.004,
      // Folded straight back over the abdomen.
      back: 90,
      // Half the 90 degrees a hovering honey bee's wing sweeps: Altshuler et al.
      // 2005, PNAS 102:18213 (doi:10.1073/pnas.0506590102).
      ahead: 45,
      color: "wings",
      opacity: 0.35,
    },
  ],
};
