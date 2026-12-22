import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieMotionHumanSecondary } from "../../../primitives/human/authoring/variation/AutoMovieMotionHumanSecondary";
import { AutoMovieMotionHumanFacial as Facial } from "../../../templates/expression/expressive/AutoMovieMotionHumanFacial";
import { actingCase, actingEvent, actingRests, actingShows, actingSpares } from "./actingCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * Each named face shows its own channels at the top of its envelope, leaves the
 * other side of a one-sided face alone, and is gone when it ends.
 */
export function facialFeatures(): readonly IMotionFeatureCase[] {
  return [
    actingCase("facial-joy-genuine", Facial.joy(Facial.JOY.genuine), [
      actingShows("mouthSmileLeft", "peak", 0.5),
      actingShows("eyeSquintLeft", "peak", 0.3),
      actingRests("mouthSmileLeft", "end"),
    ]),
    actingCase("facial-joy-polite", Facial.joy(Facial.JOY.polite), [
      actingShows("mouthSmileLeft", "peak", 0.4),
      actingSpares("eyeSquintLeft", "peak"),
    ]),
    actingCase("facial-joy-grin", Facial.joy(Facial.JOY.grin), [
      actingShows("jawOpen", "peak", 0.2),
      actingShows("mouthSmileLeft", "leave", 0.6),
    ]),
    actingCase("facial-joy-warm", Facial.joy(Facial.JOY.warmSubtle), [
      actingShows("cheekSquintLeft", "peak", 0.2),
      actingSpares("jawOpen", "peak"),
    ]),
    actingCase("facial-smirk-playful", Facial.smirk({ ...Facial.SMIRK.playful, side: "left" }), [
      actingShows("mouthSmileLeft", "peak", 0.4),
      actingSpares("mouthSmileRight", "peak"),
      actingSpares("jawOpen", "peak"),
    ]),
    actingCase("facial-smirk-smug", Facial.smirk({ ...Facial.SMIRK.smug, side: "right" }), [
      actingShows("mouthSmileRight", "peak", 0.4),
      actingSpares("mouthSmileLeft", "peak"),
    ]),
    actingCase("facial-smirk-wry", Facial.smirk({ ...Facial.SMIRK.wry, side: "left" }), [
      actingShows("mouthDimpleLeft", "peak", 0.3),
      actingSpares("mouthDimpleRight", "peak"),
    ]),
    actingCase("facial-sadness-melancholy", Facial.sadness(Facial.SADNESS.melancholy), [
      actingShows("browInnerUpLeft", "peak", 0.5),
      actingShows("mouthFrownLeft", "leave", 0.4),
      actingRests("browInnerUpLeft", "end"),
    ]),
    actingCase("facial-sadness-dejected", Facial.sadness(Facial.SADNESS.dejected), [
      actingShows("eyeLookDownLeft", "peak", 0.4),
      actingShows("eyeBlinkLeft", "blink1Shut", 0.9),
    ]),
    actingCase("facial-sadness-grief", Facial.sadness(Facial.SADNESS.grief), [
      actingShows("browInnerUpLeft", "peak", 0.7),
      actingShows("eyeBlinkLeft", "blink1Shut", 0.9),
    ]),
    actingCase("facial-anger-simmering", Facial.anger(Facial.ANGER.simmering), [
      actingShows("mouthPressLeft", "peak", 0.5),
      actingSpares("jawOpen", "peak"),
    ]),
    actingCase("facial-anger-fierce", Facial.anger(Facial.ANGER.fierce), [
      actingShows("browDownLeft", "peak", 0.6),
      actingShows("nostrilDilateLeft", "peak", 0.4),
    ]),
    actingCase("facial-anger-snarl", Facial.anger(Facial.ANGER.snarl), [
      actingShows("mouthUpperUpLeft", "peak", 0.45),
      actingShows("jawOpen", "peak", 0.15),
    ]),
    actingCase("facial-glare", Facial.glare({ ...Facial.GLARE, gaze: TARGET }), [
      actingShows("browDownLeft", "peak", 0.45),
      { type: "aim", bone: "leftEye", at: { type: "world", point: PLACE }, during: { type: "at", instants: [actingEvent("peak"), actingEvent("leave")] }, maximum: 2 },
      actingSpares("eyeBlinkLeft", "leave"),
    ]),
    actingCase("facial-fear-uneasy", Facial.fear(Facial.FEAR.uneasy), [
      actingShows("eyeWideLeft", "peak", 0.3),
    ]),
    actingCase("facial-fear-frightened", Facial.fear(Facial.FEAR.frightened), [
      actingShows("eyeWideLeft", "peak", 0.6),
      actingShows("mouthStretchLeft", "peak", 0.5),
    ]),
    actingCase("facial-fear-terror", Facial.fear(Facial.FEAR.terror), [
      actingShows("jawOpen", "peak", 0.4),
      actingRests("eyeWideLeft", "end"),
    ]),
    actingCase("facial-surprise-mild", Facial.surprise(Facial.SURPRISE.mild), [
      actingShows("browInnerUp", "peak", 0.4),
    ]),
    actingCase("facial-surprise-startled", Facial.surprise(Facial.SURPRISE.startled), [
      actingShows("jawOpen", "peak", 0.35),
      actingSpares("mouthStretchLeft", "peak"),
      { type: "last", from: actingEvent("start"), to: actingEvent("peak"), maximum: 0.15 },
    ]),
    actingCase("facial-surprise-stunned", Facial.surprise(Facial.SURPRISE.stunned), [
      actingShows("eyeWideLeft", "peak", 0.6),
    ]),
    actingCase("facial-disgust-distaste", Facial.disgust(Facial.DISGUST.distaste), [
      actingShows("noseSneerLeft", "peak", 0.3),
    ]),
    actingCase("facial-disgust", Facial.disgust({
      ...Facial.DISGUST.disgust,
      head: { ...Facial.DISGUST.disgust.head, turn: { ...Facial.DISGUST_RECOIL, toward: "right" } },
    }), [
      actingShows("noseSneerLeft", "peak", 0.6),
    ]),
    actingCase("facial-disgust-revulsion", Facial.disgust(Facial.DISGUST.revulsion), [
      actingShows("tongueOut", "peak", 0.1),
    ]),
    actingCase("facial-contempt", Facial.contempt({ ...Facial.CONTEMPT, side: "left" }), [
      actingShows("mouthDimpleLeft", "peak", 0.45),
      actingSpares("mouthDimpleRight", "peak"),
    ]),
    actingCase("facial-confusion", Facial.confusion({
      ...Facial.CONFUSION, side: "left",
      head: { turn: { ...Facial.CONFUSION_TILT, toward: "right" } },
    }), [
      actingShows("browDownLeft", "peak", 0.35),
      actingShows("browInnerUpRight", "peak", 0.25),
    ]),
    actingCase("facial-concentration-calm", Facial.concentration(Facial.CONCENTRATION.calm), [
      actingShows("browDownLeft", "peak", 0.35),
      actingShows("browDownLeft", "leave", 0.35),
    ]),
    actingCase("facial-concentration-intense", Facial.concentration({ ...Facial.CONCENTRATION.intense, gaze: TARGET }), [
      actingShows("eyeSquintLeft", "peak", 0.35),
    ]),
    actingCase("facial-concentration-strained", Facial.concentration(Facial.CONCENTRATION.strained), [
      actingShows("tongueTipLeft", "peak", 0.25),
    ]),
    actingCase("facial-skepticism", Facial.skepticism({ ...Facial.SKEPTICISM, side: "left" }), [
      actingShows("browOuterUpLeft", "peak", 0.55),
      actingShows("browDownRight", "peak", 0.3),
      actingSpares("browOuterUpRight", "peak"),
    ]),
    actingCase("facial-awe", Facial.awe({ ...Facial.AWE, gaze: TARGET }), [
      actingShows("eyeWideLeft", "peak", 0.3),
      { type: "last", from: actingEvent("start"), to: actingEvent("peak"), minimum: 0.6 },
    ]),
    actingCase("facial-pain-wince-sharp", Facial.painWince(Facial.PAIN_WINCE.sharpWince), [
      actingShows("eyeBlinkLeft", "peak", 0.7),
      actingShows("noseSneerLeft", "peak", 0.5),
    ]),
    actingCase("facial-pain-wince-ache", Facial.painWince(Facial.PAIN_WINCE.sustainedAche), [
      actingShows("mouthFrownLeft", "leave", 0.3),
    ]),
    actingCase("facial-pain-wince-grit", Facial.painWince(Facial.PAIN_WINCE.gritTeeth), [
      actingShows("mouthPressLeft", "peak", 0.5),
      actingSpares("jawOpen", "peak"),
    ]),
    actingCase("facial-exhaustion", Facial.exhaustion({ ...Facial.EXHAUSTION, nod: Facial.MICRO_NOD }), [
      actingShows("eyeDroopLeft", "peak", 0.4),
      actingShows("eyeBlinkLeft", "blink1Shut", 0.9),
    ]),
    // The same face while the chest still heaves after an effort.
    actingCase("facial-exhaustion-breathing", Facial.exhaustion(Facial.EXHAUSTION), [
      actingShows("eyeDroopLeft", "peak", 0.4),
    ], [
      AutoMovieMotionHumanSecondary.breath({ rate: 15, exertion: [{ start: 0, end: 4, level: 1, recovery: 4 }] }),
    ]),
    actingCase("facial-relief", Facial.relief(Facial.RELIEF), [
      actingShows("jawOpen", "exhale", 0.1),
      actingShows("mouthSmileLeft", "leave", 0.2),
      actingRests("jawOpen", "leave"),
    ]),
    actingCase("facial-embarrassment", Facial.embarrassment({
      ...Facial.EMBARRASSMENT, side: "right",
      head: { ...Facial.EMBARRASSMENT.head, turn: { ...Facial.EMBARRASSMENT_TURN, toward: "right" } },
    }), [
      actingShows("eyeLookDownLeft", "peak", 0.4),
      actingShows("eyeLookOutRight", "peak", 0.3),
      actingShows("eyeBlinkLeft", "blink2Shut", 0.9),
    ]),
    actingCase("facial-boredom", Facial.boredom({ ...Facial.BOREDOM, side: "left" }), [
      actingShows("eyeDroopLeft", "peak", 0.35),
      actingShows("eyeLookOutLeft", "peak", 0.2),
    ]),
    actingCase("facial-tearful-tremble", Facial.tearfulTremble(Facial.TEARFUL_TREMBLE), [
      actingShows("browInnerUp", "quiver1", 0.6),
      actingShows("chinDimple", "quiver2", 0.25),
      actingShows("eyeBlinkLeft", "blink2Shut", 0.9),
      actingShows("neckTensionLeft", "gulp2", 0.3),
      actingRests("browInnerUp", "end"),
    ]),
    actingCase("facial-eye-roll", Facial.eyeRoll({ ...Facial.EYE_ROLL, direction: "leftToRight" }), [
      actingShows("eyeLookOutLeft", "toTop", 0.7),
      actingShows("eyeLookUpLeft", "over", 0.8),
      actingShows("eyeLookOutRight", "home", 0.7),
      actingRests("eyeLookUpLeft", "end"),
    ]),
    actingCase("facial-squint", Facial.squint(Facial.REACTIONS.squint), [
      actingShows("eyeSquintLeft", "peak", 0.7),
    ]),
    actingCase("facial-pout", Facial.pout(Facial.PLAYFUL_BEATS.pout), [
      actingShows("mouthPucker", "peak", 0.4),
      actingRests("mouthPucker", "end"),
    ]),
    actingCase("facial-tongue-out", Facial.tongueOut(Facial.PLAYFUL_BEATS.tongueOut), [
      actingShows("tongueOut", "peak", 0.5),
      actingRests("tongueOut", "end"),
    ]),
    actingCase("facial-wide-eyed", Facial.wideEyed(Facial.REACTIONS.wideEyed), [
      actingShows("eyeWideLeft", "peak", 0.8),
    ]),
    actingCase("facial-nostril-flare", Facial.nostrilFlare(Facial.REACTIONS.nostrilFlare), [
      actingShows("nostrilDilateLeft", "peak", 0.8),
    ]),
    actingCase("facial-gulp", Facial.gulp({ ...Facial.GULP, dart: { ...Facial.GULP_DART, side: "left" } }), [
      actingShows("neckTensionLeft", "gulp2", 0.45),
      actingShows("eyeLookOutLeft", "gulp2", 0.4),
      actingRests("neckTensionLeft", "end"),
    ]),
  ];
}

/** A place in front of the performer at eye height. */
const PLACE: IAutoMovieVector3 = { x: 0, y: 1.6, z: 2 };

const TARGET = {
  type: "world",
  transform: { position: PLACE, rotation: { x: 0, y: 0, z: 0, w: 1 } },
} as const;
