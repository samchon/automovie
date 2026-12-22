import { AutoMovieMotionHumanAdHocSurface as AdHoc } from "../../../templates/locomotion/terrain/AutoMovieMotionHumanAdHocSurface";
import { socialActCase } from "../internal/socialActCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

const { ONE, prop } = socialActCase;

const step = prop("step", { x: 0, y: 0.2, z: 0.3 }, { top: { x: 0, y: 0, z: 0 } });
const ledge = prop("ledge", { x: 0, y: 0.5, z: -0.2 }, {
  seat: { x: 0, y: 0, z: 0 }, left: { x: 0.25, y: 0, z: 0 }, right: { x: -0.25, y: 0, z: 0 },
});

/** Squeezing past, perching and resting a foot on what the scene offers. */
export function adHocSurfaceFeatures(): readonly IMotionFeatureCase[] {
  return [
    socialActCase({
      name: "surface-pass-tight-space", performers: ONE, order: ["walk", "release"],
      tracks: [["a", "act", () => AdHoc.braceAndPassTightSpace({
        approach: 0.6, hold: 3, withdraw: 0.6, passSide: "faceLeft", armTuck: "handsAtChest",
        route: { target: { type: "world", transform: {
          position: { x: 0, y: 0, z: 1.5 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
        } } },
      })]],
    }),
    ...(["braceEdge", "elbowsOnKnees", "armsCrossed", "pockets"] as const).map((handPose) =>
      socialActCase({
        name: `surface-perch-${handPose.toLowerCase()}`, performers: ONE,
        order: ["contact", "seated", "rise"], props: [ledge],
        tracks: [["a", "act", () => AdHoc.perchAndPropOnSurface({
          style: "edgePerch", seat: { type: "site", entity: "ledge", site: "seat" },
          handPose, edges: {
            left: { type: "site", entity: "ledge", site: "left" },
            right: { type: "site", entity: "ledge", site: "right" },
          },
          sitSeconds: 0.8, holdSeconds: 2, dismountSeconds: 1,
        })]],
      })),
    socialActCase({
      name: "surface-foot-prop", performers: ONE, order: ["rest", "relax"], props: [step],
      tracks: [["a", "act", () => AdHoc.footPropAndStepRest({
        approach: 0.7, hold: 2, withdraw: 0.6, foot: "right",
        support: { type: "site", entity: "step", site: "top" }, forearmOnThigh: true,
      })]],
    }),
  ];
}
