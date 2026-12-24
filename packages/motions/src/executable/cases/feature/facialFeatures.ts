import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type { AutoMovieFacialControlChannel, AutoMovieHumanoidBone, IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieMotionHumanFaceAct } from "../../../primitives/human/authoring/face/AutoMovieMotionHumanFaceAct";
import { AutoMovieMotionHumanSecondary } from "../../../primitives/human/authoring/variation/AutoMovieMotionHumanSecondary";
import { AutoMovieMotionHumanFacial as Facial } from "../../../templates/expression/expressive/AutoMovieMotionHumanFacial";
import { HAND_BREADTHS } from "../internal/bodyLengths";
import {
  actingAt, actingBends, actingCase, actingDuring, actingEvent, actingMeets, actingPast, actingRests, actingShows, actingSpares,
} from "./actingCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * Each named face shows its own channels at the top of its envelope, leaves the
 * other side of a one-sided face alone, and is gone when it ends. The head, the
 * trunk, the eyes and the hand that go with it do so by the stated amount.
 */
export function facialFeatures(): readonly IMotionFeatureCase[] {
  return [
    actingCase("facial-joy-genuine", Facial.joy(Facial.JOY.genuine), [
      actingShows("mouthSmileLeft", "peak", 0.5),
      actingShows("eyeSquintLeft", "full", 0.3),
      actingRests("mouthSmileLeft", "end"),
      // The cheeks set in once the corners of the mouth are on their way, and are there still when those have gone.
      actingRests("cheekSquintLeft", "trail"), actingShows("mouthSmileLeft", "trail", TRACE),
      actingRests("mouthSmileLeft", "gone"), actingShows("cheekSquintLeft", "gone", TRACE),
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
    // Faces of the author's own: one alike on both sides, one led by the right side.
    actingCase("facial-show", Facial.show({
      name: "smugDoubt", channels: { browOuterUpLeft: 0.5, browOuterUpRight: 0.5, mouthPressLeft: 0.4, mouthPressRight: 0.4 },
      intensity: 1, rise: 0.3, hold: 0.8, leave: 0.4, head: { pitch: -6 },
    }), [
      actingShows("browOuterUpLeft", "peak", 0.45), actingShows("mouthPressRight", "peak", 0.35),
      actingSpares("jawOpen", "peak"), actingBends("head", "flexion", "peak", -6),
      actingRests("browOuterUpLeft", "end"),
    ]),
    actingCase("facial-show-sided", Facial.show({
      ...Facial.SMIRK.wry, name: "halfWryness", side: "right", intensity: 0.5,
    }), [
      actingShows("mouthDimpleRight", "peak", 0.15),
      actingSpares("mouthDimpleLeft", "peak"),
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
      actingBends("head", "flexion", "peak", Facial.SADNESS.melancholy.head.pitch), actingBends("head", "flexion", "end", 0),
    ]),
    actingCase("facial-sadness-dejected", Facial.sadness(Facial.SADNESS.dejected), [
      actingShows("eyeLookDownLeft", "peak", 0.4),
      actingShows("eyeBlinkLeft", "blink1Shut", 0.9),
      actingBends("head", "flexion", "peak", Facial.SADNESS.dejected.head.pitch),
      actingBends("chest", "flexion", "leave", Facial.SADNESS.dejected.chest),
    ]),
    actingCase("facial-sadness-grief", Facial.sadness(Facial.SADNESS.grief), [
      actingBends("head", "flexion", "peak", Facial.SADNESS.grief.head.pitch),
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
      ...shrinks(Facial.FEAR.frightened),
    ]),
    actingCase("facial-fear-terror", Facial.fear(Facial.FEAR.terror), [
      actingShows("jawOpen", "peak", 0.4),
      actingRests("eyeWideLeft", "end"),
      ...shrinks(Facial.FEAR.terror),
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
      // The head has turned away to the right.
      actingPast("nose", "right", "headBack", actingAt("peak", "leave"), { minimum: 0.25, per: HAND_BREADTHS }),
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
      // The head lies over to the right.
      actingPast("crown", "right", "chin", actingAt("peak", "leave"), { minimum: 0.25, per: HAND_BREADTHS }),
    ]),
    actingCase("facial-concentration-calm", Facial.concentration(Facial.CONCENTRATION.calm), [
      actingShows("browDownLeft", "peak", 0.35),
      actingShows("browDownLeft", "leave", 0.35),
    ]),
    actingCase("facial-concentration-intense", Facial.concentration({ ...Facial.CONCENTRATION.intense, gaze: TARGET }), [
      actingShows("eyeSquintLeft", "peak", 0.35), ...looks(),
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
      actingBends("head", "flexion", "peak", Facial.AWE.head.pitch), ...looks(),
    ]),
    actingCase("facial-pain-wince-sharp", Facial.painWince({
      ...Facial.PAIN_WINCE.sharpWince,
      head: { ...Facial.PAIN_WINCE.sharpWince.head, turn: { ...Facial.WINCE_TURN, toward: "left" } },
    }), [
      actingShows("eyeBlinkLeft", "peak", 0.7),
      actingShows("noseSneerLeft", "peak", 0.5),
      // The face goes away from the pain, to the left.
      actingPast("nose", "left", "headBack", actingAt("peak", "leave"), { minimum: 0.25, per: HAND_BREADTHS }),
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
      // The head sinks as often as stated and is up again between two dips.
      ...Array.from({ length: Facial.MICRO_NOD.count }, (_, i) => [
        nodded((2 * i + 1) / (2 * Facial.MICRO_NOD.count), Facial.EXHAUSTION.head.pitch + Facial.MICRO_NOD.degrees),
        nodded((i + 1) / Facial.MICRO_NOD.count, Facial.EXHAUSTION.head.pitch),
      ]).flat(),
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
      // The breath fills the chest and lifts the shoulders, and both are down when it has gone out.
      actingBends("chest", "flexion", "exhale", -Facial.RELIEF.fill.chest), actingBends("chest", "flexion", "peak", 0),
      actingBends("leftShoulder", "abduction", "exhale", Facial.RELIEF.fill.shoulders), actingBends("leftShoulder", "abduction", "peak", 0),
      // The eyes are shut while it runs out and open with the smile.
      { type: "show", channel: "eyeBlinkLeft", minimum: 0.6, during: actingDuring("out", "peak") }, actingRests("eyeBlinkLeft", "opened"),
    ]),
    actingCase("facial-relief-hand", Facial.relief({ ...Facial.RELIEF, hand: { ...Facial.GESTURES.chestRest, side: "right" } }), [
      actingMeets("palmRight", "sternum", actingDuring("reached", "leave")),
      actingShows("mouthSmileLeft", "reached", 0.2),
    ]),
    actingCase("facial-embarrassment", Facial.embarrassment({
      ...Facial.EMBARRASSMENT, side: "right",
      head: { ...Facial.EMBARRASSMENT.head, turn: { ...Facial.EMBARRASSMENT_TURN, toward: "right" } },
    }), [
      actingShows("eyeLookDownLeft", "peak", 0.4),
      actingShows("eyeLookOutRight", "peak", 0.3),
      actingShows("eyeBlinkLeft", "blink2Shut", 0.9),
      // The smile comes after the look, and the lips are pressed on it.
      actingRests("mouthSmileRight", "trail"), actingShows("mouthSmileRight", "full", 0.25), actingShows("mouthPressRight", "full", 0.3),
      actingBends("head", "flexion", "peak", Facial.EMBARRASSMENT.head.pitch),
      actingPast("nose", "right", "headBack", actingAt("peak", "leave"), { minimum: 0.25, per: HAND_BREADTHS }),
    ]),
    // The palm rubs the back of the neck there and back, as often as stated.
    actingCase("facial-embarrassment-nape", Facial.embarrassment({
      ...Facial.EMBARRASSMENT, side: "right", hand: { ...Facial.GESTURES.nape, side: "left" },
    }), [
      {
        type: "meet", on: "surface", during: actingDuring("reached", "settle"),
        a: { type: "region", region: "palmLeft" }, b: { type: "region", region: "nape" },
      },
      {
        type: "swings", point: { type: "region", region: "palmLeft" }, along: { x: -1, y: 0, z: 0 },
        count: Facial.GESTURES.nape.count, least: 0.02, during: actingDuring("reached", "settle"),
      },
      actingShows("mouthSmileRight", "reached", 0.25),
    ]),
    actingCase("facial-boredom", Facial.boredom({ ...Facial.BOREDOM, side: "left" }), [
      actingShows("eyeDroopLeft", "peak", 0.35),
      actingShows("eyeLookOutLeft", "peak", 0.2),
    ]),
    actingCase("facial-boredom-puff", Facial.boredom({ ...Facial.BOREDOM, side: "right", puff: Facial.PUFF }), [
      actingShows("cheekPuff", "puffed", 0.5), actingShows("cheekPuff", "burst", 0.5),
      actingRests("cheekPuff", "peak"), actingRests("cheekPuff", "settle"),
      // The chest fills with the air over its own slouch.
      actingBends("chest", "flexion", "puffed", Facial.BOREDOM.chest - Facial.PUFF.chest),
      actingBends("chest", "flexion", "settle", Facial.BOREDOM.chest),
      actingShows("eyeDroopRight", "puffed", 0.35),
    ]),
    actingCase("facial-tearful-tremble", Facial.tearfulTremble(Facial.TEARFUL_TREMBLE), [
      actingShows("browInnerUp", "quiver1", 0.6),
      // Every tremor has a size of its own, so the chin trembles and does not beat.
      ...Facial.TEARFUL_TREMBLE.tremors.map(({ share }, i) =>
        shows("chinDimple", `quiver${i + 1}`, share * Facial.TEARFUL_TREMBLE.intensity * Facial.TEARFUL_TREMBLE.quiver.chinDimple)),
      actingShows("eyeBlinkLeft", "blink2Shut", 0.9),
      actingShows("neckTensionLeft", "gulp2", 0.3),
      actingRests("browInnerUp", "end"),
    ]),
    actingCase("facial-eye-roll", Facial.eyeRoll({ ...Facial.EYE_ROLL, direction: "leftToRight" }), [
      actingShows("eyeLookOutLeft", "toTop", 0.7),
      actingShows("eyeLookUpLeft", "over", 0.8),
      actingShows("eyeLookOutRight", "home", 0.7),
      actingRests("eyeLookUpLeft", "end"),
      // The head leans to the side the eyes come from and is upright again at the end.
      actingPast("crown", "left", "chin", actingAt("over"), 0.01),
      { type: "past", point: { type: "region", region: "crown" }, of: { type: "region", region: "chin" }, along: { x: 1, y: 0, z: 0 }, during: actingAt("end"), minimum: -0.005, maximum: 0.005 },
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
      actingBends("chest", "flexion", "peak", Facial.REACTIONS.nostrilFlare.chest), actingBends("chest", "flexion", "end", 0),
    ]),
    actingCase("facial-gulp", Facial.gulp({ ...Facial.GULP, dart: { ...Facial.GULP_DART, side: "left" } }), [
      actingShows("neckTensionLeft", "gulp2", 0.45),
      actingShows("eyeLookOutLeft", "gulp2", 0.4),
      actingRests("neckTensionLeft", "end"),
      actingBends("head", "flexion", "gulp2", Facial.GULP.intensity * AutoMovieMotionHumanFaceAct.ORAL_HABIT_GULP_HEAD_DIP),
      actingBends("head", "flexion", "end", 0),
    ]),
  ];
}

/** A frightened body: the head is drawn back level on its neck, the chest fills and the shoulders rise. */
function shrinks(
  { head, chest, shoulders }: typeof Facial.FEAR.frightened | typeof Facial.FEAR.terror,
): readonly IMotionFeaturePromise[] {
  return [
    actingBends("neck", "flexion", "peak", head.crane), actingBends("head", "flexion", "peak", -head.crane),
    actingBends("chest", "flexion", "peak", chest), actingBends("leftShoulder", "abduction", "peak", shoulders),
    actingBends("rightShoulder", "abduction", "leave", shoulders),
  ];
}

/** Both eyes stay on the target for the whole hold. */
function looks(): readonly IMotionFeaturePromise[] {
  return (["leftEye", "rightEye"] as const).map((bone): IMotionFeaturePromise => ({
    type: "aim", bone, at: { type: "world", point: PLACE }, during: actingDuring("peak", "leave"), maximum: 2,
  }));
}

/** The head is bowed by these degrees a share of the way from the peak to the exit. */
function nodded(share: number, degrees: number): IMotionFeaturePromise {
  const bone: AutoMovieHumanoidBone = "head";
  return {
    type: "bend", bone, axis: "flexion", since: actingEvent("start"), minimum: degrees - ANGLE, maximum: degrees + ANGLE,
    during: { type: "at", instants: [{ type: "share", from: actingEvent("peak"), to: actingEvent("leave"), share }] },
  };
}

/** A channel has this weight at an instant, and not more. */
function shows(channel: AutoMovieFacialControlChannel, event: string, weight: number): IMotionFeaturePromise {
  return { type: "show", channel, during: actingAt(event), minimum: weight - WEIGHT, maximum: weight + WEIGHT };
}

const { FILM_REFINEMENT_ANGLE: ANGLE } = AutoMovieGeometryFilmToleranceOperations;

/** The least weight of a channel that has begun to move or has not come to rest. */
const TRACE = 0.001;

/** How exactly a stated weight has to show. */
const WEIGHT = 0.01;

/** A place in front of the performer at eye height. */
const PLACE: IAutoMovieVector3 = { x: 0, y: 1.6, z: 2 };

const TARGET = {
  type: "world",
  transform: { position: PLACE, rotation: { x: 0, y: 0, z: 0, w: 1 } },
} as const;
