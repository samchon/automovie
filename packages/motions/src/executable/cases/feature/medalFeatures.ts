import { AutoMovieArchetypeNecklace } from "@automovie/archetypes";

import { requireArchetypeFixture } from "../../../internal/object-affordances/requireArchetypeFixture";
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
      performers: [
        { subject: "a", body: "m-average" },
        { subject: "b", body: "m-average", at: { x: 0, y: 0, z: 0.55 }, yaw: 180 },
      ],
      props: [
        {
          ...AutoMovieMotionHumanObject.prop(
            "medal",
            requireArchetypeFixture(
              AutoMovieArchetypeNecklace.create({ kind: "ribbon" }),
            ),
            { at: { x: 0, y: 1, z: 0.3 }, yaw: 0 },
          ),
          held: { subject: "a", side: "right", site: "holdRight" },
        },
      ],
      composition: {
        type: "parallel",
        parts: [
          AutoMovieMotionHumanChain.subject("b").play({
            name: "bow",
            template: AutoMovieMotionHumanEveryday.gesture,
            params: { kind: "bow" },
          }).node,
          AutoMovieMotionHumanChain.subject("a").play({
            name: "award",
            template: AutoMovieMotionHumanWardrobe.placeOverHead,
            params: {
              prop: "medal",
              partner: "b",
              side: "right",
              lift: 1,
              lower: 0.8,
              seat: 0.5,
              recover: 0.8,
            },
          }).node,
        ],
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
