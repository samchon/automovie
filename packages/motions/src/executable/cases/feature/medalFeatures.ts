import { AutoMovieArchetypeNecklace } from "@automovie/archetypes";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieModelDeclaration, IAutoMovieMotionHumanGesture, IAutoMovieMotionPerformance } from "@automovie/interface";

import { AutoMovieMotionHumanPose } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanWardrobe } from "../../../templates/everyday/dressing/AutoMovieMotionHumanWardrobe";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * A held medal is raised over a partner's crown and laid around the neck, worn
 * on the chest once both hands let go.
 */
export function medalFeatures(stage?: {
  ribbon: IAutoMovieModelDeclaration;
  bow: IAutoMovieMotionHumanGesture.IStroke;
}): readonly IMotionFeatureCase[] {
  return [
    {
      name: "medal-over-head",
      location: { file: "packages/motions/src/executable/cases/feature/medalFeatures.ts", line: 21, column: 7 },
      performers: [
        { subject: "a", body: "m-average" },
        { subject: "b", body: "m-average", at: { x: 0, y: 0, z: 0.55 }, yaw: 180 },
      ],
      get props(): readonly IAutoMovieMotionPerformance.IProp[] {
        return [
          {
            ...AutoMovieMotionHumanObject.prop({
              id: "medal",
              location: { file: "packages/motions/src/executable/cases/feature/medalFeatures.ts", line: 31, column: 15 },
              subject: stage?.ribbon ?? defaultRibbon(),
              frame: { position: { x: 0, y: 1, z: 0.3 }, rotation: AutoMovieGeometryQuaternion.identity() },
            }),
            held: { subject: "a", side: "right", site: "holdRight" },
          },
        ];
      },
      get composition() {
        return [
          AutoMovieMotionHumanChain.subject("b").play({
            id: "bow",
            location: { file: "packages/motions/src/executable/cases/feature/medalFeatures.ts", line: 43, column: 13 },
            ...AutoMovieMotionHumanEveryday.gesture(stage?.bow ?? DEFAULT_BOW),
          }),
          AutoMovieMotionHumanChain.subject("a").play({
            id: "award",
            location: { file: "packages/motions/src/executable/cases/feature/medalFeatures.ts", line: 48, column: 13 },
            ...AutoMovieMotionHumanWardrobe.placeOverHead({
              prop: "medal",
              partner: "b",
              side: "right",
              lift: 1,
              lower: 0.8,
              seat: 0.5,
              recover: 0.8,
            }),
          }),
        ];
      },
      promises: [
        {
          type: "meet",
          a: { type: "site", prop: "medal", site: "wear" },
          b: { type: "region", subject: "b", region: "nape" },
          during: { type: "at", instants: [{ type: "film", bound: "end" }] },
        },
        {
          type: "contact",
          part: "rightHand",
          kind: "grip",
          with: "medal",
          open: false,
          during: { type: "at", instants: [{ type: "film", bound: "end" }] },
        },
      ],
    },
  ];
}

function defaultRibbon(): IAutoMovieModelDeclaration {
  return AutoMovieArchetypeNecklace.create(
    {
      location: { file: "packages/motions/src/executable/cases/feature/medalFeatures.ts", line: 87, column: 5 },
      kind: "ribbon",
      id: "medal",
    },
    1,
  );
}

const DEFAULT_BOW: IAutoMovieMotionHumanGesture.IStroke = {
  clock: {
    phases: [
      { name: "prepare", length: 0.5, fixed: true },
      { name: "strokeStart", length: 1.5, fixed: true },
      { name: "strokeEnd", length: 0.4, fixed: true },
      { name: "retract", length: 0.5, fixed: true },
    ],
  },
  operations: [
    AutoMovieMotionHumanPose.add({
      angles: { neck: [20, 0, 0], head: [15, 0, 0] },
      start: "prepare",
      end: "end",
      rise: { start: "prepare", end: "strokeStart" },
      fall: { start: "retract", end: "end" },
    }),
  ],
};
