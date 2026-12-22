import { AutoMovieArchetypePhone } from "@automovie/archetypes";
import type { IAutoMovieCompilerLocation } from "@automovie/interface";

import { AutoMovieMotionHumanShowcase as Showcase } from "../../../templates/performance/play/AutoMovieMotionHumanShowcase";
import { socialActCase } from "../internal/socialActCase";
import { actingAt, actingCase, actingDuring, actingMoves, actingOrder, actingPast, actingShows } from "./actingCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { gripsOn, siteAt, workCase } from "./workCase";

const LOCATION: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/executable/cases/feature/showcaseFeatures.ts", line: 13, column: 7,
};

/** A lens at eye height three metres ahead of the performer. */
const AT = { x: 0, y: 1.6, z: 3 } as const;
const LENS = { type: "world", transform: { position: AT, rotation: { x: 0, y: 0, z: 0, w: 1 } } } as const;

/** The head faces the lens. */
const facing = (during: IMotionFeatureCase.Span): IMotionFeaturePromise =>
  ({ type: "aim", bone: "head", at: { type: "world", point: AT }, during, maximum: 15 });

/** Poses for a camera. None has been played yet. */
export function showcaseFeatures(): readonly IMotionFeatureCase[] {
  const kept = actingDuring("stroke", "strokeLeave");
  const still = (["soleLeft", "soleRight"] as const).map((sole) => actingMoves(sole, "start", "end", { maximum: 0.01 }));
  return [
    actingCase("showcase-model-editorial", Showcase.modelShowcasePose({ ...Showcase.MODEL_SHOWCASE_POSE.editorial, lens: LENS }), [
      facing(kept),
      // Turned to the left, the right shoulder is the nearer one.
      actingPast("shoulderRight", "ahead", "shoulderLeft", kept, 0.1),
      { type: "meet", a: { type: "region", region: "palmLeft" }, b: { type: "region", region: "hipLeft" }, during: kept },
      ...still,
    ]),
    actingCase("showcase-model-lapel", Showcase.modelShowcasePose({ ...Showcase.MODEL_SHOWCASE_POSE.lapel, lens: LENS }), [
      facing(kept),
      actingPast("shoulderLeft", "ahead", "shoulderRight", kept, 0.05),
      actingPast("palmLeft", "above", "abdomen", kept),
      ...still,
    ]),
    actingCase("showcase-turnaround", Showcase.turnaroundShowcase({
      lens: LENS, toward: "left", open: 0.6, quarter: 1.1, pause: 0.6, arms: { raise: 28, shoulder: 8, elbow: 15 }, lift: 0.04,
    }), [
      actingOrder("turn1", "pause1", "pause2", "pause3", "pause4"),
      // The chest is to the left, away and to the right of the lens in turn.
      actingPast("sternum", "left", "upperBack", actingAt("pause1"), 0.1),
      actingPast("sternum", "behind", "upperBack", actingAt("pause2"), 0.1),
      actingPast("sternum", "right", "upperBack", actingAt("pause3"), 0.1),
      facing(actingDuring("pause4", "close")),
      actingShows("mouthSmileLeft", "pause4", 0.4),
      ...still,
      { type: "end", base: "standing" },
    ]),
    actingCase("showcase-selfie-stand", Showcase.portraitSelfiePose({
      ...Showcase.PORTRAIT_SELFIE_POSE.playful, camera: { type: "stand", lens: LENS }, hand: { side: "right", accent: "victory" },
    }), [
      facing(kept),
      actingPast("palmRight", "right", "cheekRight", kept, 0.04),
      actingShows("eyeBlinkRight", "stroke", 0.9),
      ...still,
    ]),
    workCase({
      name: "showcase-selfie-phone",
      props: [socialActCase.inHand(
        "phone", AutoMovieArchetypePhone.create({ location: LOCATION, id: "phone", model: "iphone16" }), "right", "selfiePinch",
      )],
      play: Showcase.portraitSelfiePose({
        ...Showcase.PORTRAIT_SELFIE_POSE.bright, camera: { type: "phone", phone: "phone", side: "right" },
        hand: { side: "left", accent: "wave" }, waves: { count: 3, degrees: 18 },
      }),
      promises: [
        gripsOn("right", "phone", "selfiePinch", "stroke", "strokeLeave"),
        { type: "aim", bone: "head", at: siteAt("phone", "screen"), during: kept, maximum: 15 },
        { type: "apart", a: siteAt("phone", "screen"), b: { type: "region", region: "nose" }, during: kept, minimum: 0.3 },
      ],
    }),
  ];
}
