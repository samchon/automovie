import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import { AutoMovieArchetypeNecklace } from "@automovie/archetypes";

import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanWardrobe } from "../../../templates/everyday/dressing/AutoMovieMotionHumanWardrobe";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * A held medal is raised over a partner's crown and laid around the neck, worn
 * on the chest once both hands let go.
 */
export function medalFeatures(): readonly IMotionFeatureCase[] {
  return [
    {
      name: "medal-over-head",
      location: { file: "packages/motions/src/executable/cases/feature/medalFeatures.ts", line: 19, column: 7 },
      performers: [
        { subject: "a", body: "m-average" },
        { subject: "b", body: "m-average", at: { x: 0, y: 0, z: 0.55 }, yaw: 180 },
      ],
      props: [
        {
          ...AutoMovieMotionHumanObject.prop({
            id: "medal",
            location: { file: "packages/motions/src/executable/cases/feature/medalFeatures.ts", line: 28, column: 13 },
            subject: requireArchetypeFixture(
              AutoMovieArchetypeNecklace.create({ kind: "ribbon" }),
            ),
            frame: { position: { x: 0, y: 1, z: 0.3 }, rotation: AutoMovieGeometryQuaternion.identity() },
          }),
          held: { subject: "a", side: "right", site: "holdRight" },
        },
      ],
      composition: [
        AutoMovieMotionHumanChain.subject("b").play({
          id: "bow",
          location: { file: "packages/motions/src/executable/cases/feature/medalFeatures.ts", line: 40, column: 11 },
          ...AutoMovieMotionHumanEveryday.gesture({ kind: "bow" }),
        }),
        AutoMovieMotionHumanChain.subject("a").play({
          id: "award",
          location: { file: "packages/motions/src/executable/cases/feature/medalFeatures.ts", line: 45, column: 11 },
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
      ],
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
