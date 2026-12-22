import { AutoMovieArchetypePhone } from "@automovie/archetypes";
import { AutoMovieMotionHumanShowcase as Showcase } from "@automovie/motions";

import { SceneBuild } from "../../../scenes/data/SceneBuild";
import { MotionFixture } from "./MotionFixture";

const { act }: typeof SceneBuild = SceneBuild;
const { acting, inHand, work, world } = MotionFixture;

/** Poses for a lens at eye height three metres ahead, and for a phone in the performer's own hand. */
export function showcaseFixtures(): readonly MotionFixture[] {
  const lens = world(0, 1.6, 3);
  return [
    acting(act("modelShowcasePose", { ...Showcase.MODEL_SHOWCASE_POSE.editorial, lens })),
    acting(act("turnaroundShowcase", {
      lens, toward: "left", open: 0.6, quarter: 1.1, pause: 0.6, arms: { raise: 28, shoulder: 8, elbow: 15 }, lift: 0.04,
    })),
    acting(act("portraitSelfiePose", {
      ...Showcase.PORTRAIT_SELFIE_POSE.playful, camera: { type: "stand", lens }, hand: { side: "right", accent: "victory" },
    })),
    work({
      props: [inHand("phone", AutoMovieArchetypePhone.create({
        location: { file: "gallery/src/motions/package/fixtures/showcaseFixtures.ts", line: 1, column: 1 }, id: "phone", model: "iphone16",
      }), "right", "selfiePinch")],
      play: act("portraitSelfiePose", {
        ...Showcase.PORTRAIT_SELFIE_POSE.bright, camera: { type: "phone", phone: "phone", side: "right" },
        hand: { side: "left", accent: "wave" }, waves: { count: 3, degrees: 18 },
      }),
    }),
  ];
}
