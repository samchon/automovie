import { AutoMovieArchetypeCyclingHelmet } from "@automovie/archetypes";

import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanWardrobe } from "../../../templates/everyday/dressing/AutoMovieMotionHumanWardrobe";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * A held helmet is raised over the crown and seated on the head, where it stays
 * while the hands let go.
 */
export function helmetFeatures(): readonly IMotionFeatureCase[] {
  return [
    {
      name: "helmet-put-on",
      location: { file: "packages/motions/src/executable/cases/feature/helmetFeatures.ts", line: 17, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      props: [
        {
          ...AutoMovieMotionHumanObject.prop(
            "helmet",
            requireArchetypeFixture(AutoMovieArchetypeCyclingHelmet.create()),
            { at: { x: 0, y: 1, z: 0.35 }, yaw: 0 },
          ),
          held: { subject: "a", side: "right", site: "hold" },
        },
      ],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "helmet",
        location: { file: "packages/motions/src/executable/cases/feature/helmetFeatures.ts", line: 31, column: 9 },
        ...AutoMovieMotionHumanWardrobe.dressHelmet({
          prop: "helmet",
          lift: 1,
          lower: 0.8,
          seat: 0.5,
          recover: 0.8,
        }),
      }),
      promises: [
        { type: "order", instants: ["lifted", "placed", "release", "relax"] },
        {
          type: "meet",
          a: { type: "site", prop: "helmet", site: "wear" },
          b: { type: "region", region: "crown" },
          during: {
            type: "at",
            instants: ["release", { type: "film", bound: "end" }],
          },
        },
        {
          type: "contact",
          part: "rightHand",
          kind: "grip",
          with: "helmet",
          open: false,
          during: { type: "at", instants: [{ type: "film", bound: "end" }] },
        },
      ],
    },
  ];
}
