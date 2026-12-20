import { AutoMovieArchetypeDog } from "@automovie/archetypes";

import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanScene } from "../../../templates/scene/AutoMovieMotionHumanScene";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * On a cue the partner walks up to a standing dog and, when a touch is asked,
 * lays the right palm on the named site as the hand arrives.
 */
export function dogPartnerFeatures(): readonly IMotionFeatureCase[] {
  return [
    {
      name: "scene-dog-partner-touch",
      location: { file: "packages/motions/src/executable/cases/feature/dogPartnerFeatures.ts", line: 17, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      props: [
        AutoMovieMotionHumanObject.prop(
          "dog",
          requireArchetypeFixture(
            AutoMovieArchetypeDog.create({
              mass: AutoMovieArchetypeDog.REFERENCE.mass,
              collar: { width: 0.03, thickness: 0.005, leadLength: 1.2, leadRadius: 0.005 },
            }),
          ),
          // Two metres ahead, facing the partner.
          { at: { x: 0, y: 0, z: 2 }, yaw: 180 },
        ),
      ],
      cues: { call: [{ name: "go", time: 0.5 }] },
      composition: AutoMovieMotionHumanScene.dogPartner(
        AutoMovieMotionHumanChain.subject("a"),
        {
          dog: "dog",
          cue: { of: "call", event: "go" },
          // The lead's handle, the one site the stock dog offers a hand.
          site: "lead",
          touch: true,
        },
      ),
      promises: [
        {
          type: "travel",
          point: { type: "joint", subject: "a", bone: "hips" },
          from: { type: "film", bound: "start" },
          to: ARRIVED,
          measure: "floor",
          minimum: 0.5,
        },
        {
          type: "meet",
          a: { type: "region", subject: "a", region: "palmRight" },
          b: { type: "site", prop: "dog", site: "lead" },
          during: { type: "at", instants: [ARRIVED] },
        },
      ],
    },
  ];
}

/** The second the touching hand arrives. */
const ARRIVED: IMotionFeatureCase.IEvent = {
  type: "event",
  subject: "a",
  event: "ready",
  action: "touch",
};
