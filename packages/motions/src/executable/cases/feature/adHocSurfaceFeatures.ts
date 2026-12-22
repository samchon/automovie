import { AutoMovieArchetypePlyoBox, AutoMovieArchetypeWall } from "@automovie/archetypes";
import type { IAutoMovieCompilerLocation } from "@automovie/interface";

import { AutoMovieMotionHumanAdHocSurface as AdHoc } from "../../../templates/locomotion/terrain/AutoMovieMotionHumanAdHocSurface";
import { socialActCase } from "../internal/socialActCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

const { ONE, at, fixture, siteOf, world } = socialActCase;

const LOCATION: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/executable/cases/feature/adHocSurfaceFeatures.ts",
  line: 1,
  column: 1,
};

/** Metres of the low wall's top above the floor. */
const LEDGE: number = 0.8;

/** Where each way of resting the hands puts them. */
const HANDS: readonly AdHoc.PerchHands[] = [
  { handPose: "braceEdge", edges: { left: world(0.3, LEDGE, -0.2), right: world(-0.3, LEDGE, -0.2) } },
  { handPose: "elbowsOnKnees" },
  { handPose: "armsCrossed" },
  { handPose: "pockets" },
];

/** Squeezing past, perching and resting a foot on what the scene offers. */
export function adHocSurfaceFeatures(): readonly IMotionFeatureCase[] {
  return [
    socialActCase({
      name: "surface-pass-tight-space", performers: ONE, order: ["walk", "release"],
      tracks: [["a", "act", () => AdHoc.braceAndPassTightSpace({
        approach: 0.6, hold: 3, withdraw: 0.6, passSide: "faceLeft", armTuck: "handsAtChest",
        route: { target: world(0, 0, 1.5) },
      })]],
    }),
    ...HANDS.map((hands) => socialActCase({
      name: `surface-perch-${hands.handPose.toLowerCase()}`, performers: ONE,
      order: ["contact", "seated", "rise"],
      props: [fixture("ledge", AutoMovieArchetypeWall.create({
        location: LOCATION, kind: "low", height: LEDGE, length: 2, thickness: 0.3, mass: 600,
      }), at(0, 0, -0.3))],
      tracks: [["a", "act", () => AdHoc.perchAndPropOnSurface({
        ...hands, style: "edgePerch", seat: siteOf("ledge", "perchEdge"),
        lowerSeconds: 0.5, settleSeconds: 0.3, holdSeconds: 2, dismountSeconds: 1,
      })]],
    })),
    // The sole rests on the near part of the box, under the performer's right hip.
    socialActCase({
      name: "surface-foot-prop", performers: ONE, order: ["rest", "relax"],
      props: [fixture("step", AutoMovieArchetypePlyoBox.create({
        location: LOCATION, kind: "wood", height: 0.3, width: 0.7, depth: 0.55, mass: 19,
      }), at(0, 0, 0.5))],
      tracks: [["a", "act", () => AdHoc.footPropAndStepRest({
        approach: 0.7, hold: 2, withdraw: 0.6, foot: "right",
        support: world(-0.1, 0.3, 0.35), forearmOnThigh: true,
      })]],
    }),
  ];
}
