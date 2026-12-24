import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type { AutoMovieHumanSide, AutoMovieHumanoidBone, IAutoMovieVector3 } from "@automovie/interface";

import { facialRecipe } from "../../../internal/facial-expression/facialRecipe";
import type { IFacialSided } from "../../../internal/facial-expression/IFacialSided";
import { sidedRecipe } from "../../../internal/facial-expression/sidedRecipe";
import { CLOSED_LIDS } from "../../../internal/oculomotor/CLOSED_LIDS";
import { AutoMovieMotionHumanFaceAct } from "../../../primitives/human/authoring/face/AutoMovieMotionHumanFaceAct";
import { AutoMovieMotionHumanSecondary } from "../../../primitives/human/authoring/variation/AutoMovieMotionHumanSecondary";
import { AutoMovieMotionHumanFacial as Facial } from "../../../templates/expression/expressive/AutoMovieMotionHumanFacial";
import { HAND_BREADTHS } from "../internal/bodyLengths";
import { facePromises } from "../internal/facePromises";
import {
  actingAt, actingBends, actingCase, actingDuring, actingEvent, actingMeets, actingPast, actingRests, actingShows, actingSpares,
} from "./actingCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * Each named face shows every channel it declares at the declared weight from the top of its
 * envelope to its exit, leaves the other side of a one-sided face alone, and is gone when it
 * ends. The head, the trunk, the eyes and the hand that go with it do so by the stated amount.
 */
export function facialFeatures(): readonly IMotionFeatureCase[] {
  const { JOY, SMIRK, SADNESS, ANGER, FEAR, SURPRISE, DISGUST, CONCENTRATION, PAIN_WINCE, REACTIONS, PLAYFUL_BEATS } = Facial;
  const { cheekPuff, gulp } = AutoMovieMotionHumanFaceAct.ORAL_HABITS;
  return [
    actingCase("facial-joy-genuine", Facial.joy(JOY.genuine), [
      ...wears(JOY.genuine), ...trails(JOY.genuine),
      actingRests("mouthSmileLeft", "end"),
      // The cheeks set in once the corners of the mouth are on their way, and are there still when those have gone.
      actingRests("cheekSquintLeft", "trail"), actingShows("mouthSmileLeft", "trail", TRACE),
      actingRests("mouthSmileLeft", "gone"), actingShows("cheekSquintLeft", "gone", TRACE),
    ]),
    actingCase("facial-joy-polite", Facial.joy(JOY.polite), [
      ...wears(JOY.polite), actingSpares("eyeSquintLeft", "peak"),
    ]),
    actingCase("facial-joy-grin", Facial.joy(JOY.grin), [...wears(JOY.grin), ...trails(JOY.grin)]),
    actingCase("facial-joy-warm", Facial.joy(JOY.warmSubtle), [
      ...wears(JOY.warmSubtle), ...trails(JOY.warmSubtle), actingSpares("jawOpen", "peak"),
    ]),
    // Faces of the author's own: one alike on both sides, one led by the right side.
    actingCase("facial-show", Facial.show(SMUG_DOUBT), [
      ...wears(SMUG_DOUBT), actingSpares("jawOpen", "peak"),
      actingBends("head", "flexion", "peak", SMUG_DOUBT.head.pitch), actingRests("browOuterUpLeft", "end"),
    ]),
    actingCase("facial-show-sided", Facial.show({ ...HALF_WRYNESS, side: "right" }), [
      ...wearsBy("right", HALF_WRYNESS), actingSpares("mouthDimpleLeft", "peak"),
    ]),
    actingCase("facial-smirk-playful", Facial.smirk({ ...SMIRK.playful, side: "left" }), [
      ...wearsBy("left", SMIRK.playful), actingSpares("mouthSmileRight", "peak"), actingSpares("jawOpen", "peak"),
    ]),
    actingCase("facial-smirk-smug", Facial.smirk({ ...SMIRK.smug, side: "right" }), [
      ...wearsBy("right", SMIRK.smug), actingSpares("mouthSmileLeft", "peak"),
    ]),
    actingCase("facial-smirk-wry", Facial.smirk({ ...SMIRK.wry, side: "left" }), [
      ...wearsBy("left", SMIRK.wry), actingSpares("mouthDimpleRight", "peak"),
    ]),
    actingCase("facial-sadness-melancholy", Facial.sadness(SADNESS.melancholy), [
      ...wears(SADNESS.melancholy), actingRests("browInnerUpLeft", "end"),
      actingBends("head", "flexion", "peak", SADNESS.melancholy.head.pitch), actingBends("head", "flexion", "end", 0),
    ]),
    actingCase("facial-sadness-dejected", Facial.sadness(SADNESS.dejected), [
      ...wears(SADNESS.dejected), ...shuts("blink1Shut"),
      actingBends("head", "flexion", "peak", SADNESS.dejected.head.pitch),
      actingBends("chest", "flexion", "leave", SADNESS.dejected.chest),
    ]),
    actingCase("facial-sadness-grief", Facial.sadness(SADNESS.grief), [
      ...wears(SADNESS.grief), ...shuts("blink1Shut"),
      actingBends("head", "flexion", "peak", SADNESS.grief.head.pitch),
    ]),
    actingCase("facial-anger-simmering", Facial.anger(ANGER.simmering), [
      ...wears(ANGER.simmering), actingSpares("jawOpen", "peak"),
    ]),
    actingCase("facial-anger-fierce", Facial.anger(ANGER.fierce), wears(ANGER.fierce)),
    actingCase("facial-anger-snarl", Facial.anger(ANGER.snarl), wears(ANGER.snarl)),
    actingCase("facial-glare", Facial.glare({ ...Facial.GLARE, gaze: TARGET }), [
      ...wears(Facial.GLARE), ...looks(), actingSpares("eyeBlinkLeft", "leave"),
    ]),
    actingCase("facial-fear-uneasy", Facial.fear(FEAR.uneasy), wears(FEAR.uneasy)),
    actingCase("facial-fear-frightened", Facial.fear(FEAR.frightened), [
      ...wears(FEAR.frightened), ...shrinks(FEAR.frightened),
    ]),
    actingCase("facial-fear-terror", Facial.fear(FEAR.terror), [
      ...wears(FEAR.terror), actingRests("eyeWideLeft", "end"), ...shrinks(FEAR.terror),
    ]),
    actingCase("facial-surprise-mild", Facial.surprise(SURPRISE.mild), wears(SURPRISE.mild)),
    actingCase("facial-surprise-startled", Facial.surprise(SURPRISE.startled), [
      ...wears(SURPRISE.startled), actingSpares("mouthStretchLeft", "peak"),
      comesIn(SURPRISE.startled),
    ]),
    actingCase("facial-surprise-stunned", Facial.surprise(SURPRISE.stunned), wears(SURPRISE.stunned)),
    actingCase("facial-disgust-distaste", Facial.disgust(DISGUST.distaste), wears(DISGUST.distaste)),
    actingCase("facial-disgust", Facial.disgust({
      ...DISGUST.disgust,
      head: { ...DISGUST.disgust.head, turn: { ...Facial.DISGUST_RECOIL, toward: "right" } },
    }), [
      ...wears(DISGUST.disgust),
      // The head has turned away to the right.
      actingPast("nose", "right", "headBack", actingAt("peak", "leave"), { minimum: 0.25, per: HAND_BREADTHS }),
    ]),
    actingCase("facial-disgust-revulsion", Facial.disgust(DISGUST.revulsion), wears(DISGUST.revulsion)),
    actingCase("facial-contempt", Facial.contempt({ ...Facial.CONTEMPT, side: "left" }), [
      ...wearsBy("left", Facial.CONTEMPT), actingSpares("mouthDimpleRight", "peak"),
    ]),
    actingCase("facial-confusion", Facial.confusion({
      ...Facial.CONFUSION, side: "left",
      head: { turn: { ...Facial.CONFUSION_TILT, toward: "right" } },
    }), [
      ...wearsBy("left", Facial.CONFUSION),
      // The head lies over to the right.
      actingPast("crown", "right", "chin", actingAt("peak", "leave"), { minimum: 0.25, per: HAND_BREADTHS }),
    ]),
    actingCase("facial-concentration-calm", Facial.concentration(CONCENTRATION.calm), wears(CONCENTRATION.calm)),
    actingCase("facial-concentration-intense", Facial.concentration({ ...CONCENTRATION.intense, gaze: TARGET }), [
      ...wears(CONCENTRATION.intense), ...looks(),
    ]),
    actingCase("facial-concentration-strained", Facial.concentration(CONCENTRATION.strained), wears(CONCENTRATION.strained)),
    actingCase("facial-skepticism", Facial.skepticism({ ...Facial.SKEPTICISM, side: "left" }), [
      ...wearsBy("left", Facial.SKEPTICISM), actingSpares("browOuterUpRight", "peak"),
    ]),
    actingCase("facial-awe", Facial.awe({ ...Facial.AWE, gaze: TARGET }), [
      ...wears(Facial.AWE),
      comesIn(Facial.AWE),
      actingBends("head", "flexion", "peak", Facial.AWE.head.pitch), ...looks(),
    ]),
    actingCase("facial-pain-wince-sharp", Facial.painWince({
      ...PAIN_WINCE.sharpWince,
      head: { ...PAIN_WINCE.sharpWince.head, turn: { ...Facial.WINCE_TURN, toward: "left" } },
    }), [
      ...wears(PAIN_WINCE.sharpWince),
      // The face goes away from the pain, to the left.
      actingPast("nose", "left", "headBack", actingAt("peak", "leave"), { minimum: 0.25, per: HAND_BREADTHS }),
    ]),
    actingCase("facial-pain-wince-ache", Facial.painWince(PAIN_WINCE.sustainedAche), wears(PAIN_WINCE.sustainedAche)),
    actingCase("facial-pain-wince-grit", Facial.painWince(PAIN_WINCE.gritTeeth), [
      ...wears(PAIN_WINCE.gritTeeth), actingSpares("jawOpen", "peak"),
    ]),
    actingCase("facial-exhaustion", Facial.exhaustion({ ...Facial.EXHAUSTION, nod: Facial.MICRO_NOD }), [
      ...wears(Facial.EXHAUSTION), ...shuts("blink1Shut"),
      // The head sinks as often as stated and is up again between two dips.
      ...Array.from({ length: Facial.MICRO_NOD.count }, (_, i) => [
        nodded((2 * i + 1) / (2 * Facial.MICRO_NOD.count), Facial.EXHAUSTION.head.pitch + Facial.MICRO_NOD.degrees),
        nodded((i + 1) / Facial.MICRO_NOD.count, Facial.EXHAUSTION.head.pitch),
      ]).flat(),
    ]),
    // The same face while the chest still heaves after an effort.
    actingCase("facial-exhaustion-breathing", Facial.exhaustion(Facial.EXHAUSTION), wears(Facial.EXHAUSTION), [
      AutoMovieMotionHumanSecondary.breath({ rate: 15, exertion: [{ start: 0, end: 4, level: 1, recovery: 4 }] }),
    ]),
    actingCase("facial-relief", Facial.relief(Facial.RELIEF), [
      ...relieved("opened", "leave"), actingRests("jawOpen", "opened"),
      // The breath fills the chest and lifts the shoulders, and both are down when it has gone out.
      actingBends("chest", "flexion", "exhale", -Facial.RELIEF.fill.chest), actingBends("chest", "flexion", "peak", 0),
      actingBends("leftShoulder", "abduction", "exhale", Facial.RELIEF.fill.shoulders), actingBends("leftShoulder", "abduction", "peak", 0),
      // The eyes open with the smile.
      actingRests("eyeBlinkLeft", "opened"),
    ]),
    actingCase("facial-relief-hand", Facial.relief({ ...Facial.RELIEF, hand: { ...Facial.GESTURES.chestRest, side: "right" } }), [
      actingMeets("palmRight", "sternum", actingDuring("reached", "leave")),
      ...relieved("opened", "reached", "leave"),
    ]),
    actingCase("facial-embarrassment", Facial.embarrassment({
      ...Facial.EMBARRASSMENT, side: "right",
      head: { ...Facial.EMBARRASSMENT.head, turn: { ...Facial.EMBARRASSMENT_TURN, toward: "right" } },
    }), [
      ...wearsBy("right", Facial.EMBARRASSMENT), ...shuts("blink2Shut"),
      // The smile comes after the look, and the lips are pressed on it.
      actingRests("mouthSmileRight", "trail"),
      ...wearsBy("right", { ...Facial.EMBARRASSMENT.follow, intensity: Facial.EMBARRASSMENT.intensity }, ["full", "leave"]),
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
        count: Facial.GESTURES.nape.count, during: actingDuring("reached", "settle"),
      },
      // Each rub goes half the breadth of the hand to the other side, and half back.
      ...Array.from({ length: 2 * Facial.GESTURES.nape.count }, (_, i): IMotionFeaturePromise => ({
        type: "travel", point: { type: "region", region: "palmLeft" }, along: { x: i % 2 === 0 ? -1 : 1, y: 0, z: 0 },
        from: rubbed(i), to: rubbed(i + 1), minimum: 0.44, per: HAND_BREADTHS,
      })),
      ...wearsBy("right", { ...Facial.EMBARRASSMENT.follow, intensity: Facial.EMBARRASSMENT.intensity }, ["reached"]),
    ]),
    actingCase("facial-boredom", Facial.boredom({ ...Facial.BOREDOM, side: "left" }), wearsBy("left", Facial.BOREDOM)),
    actingCase("facial-boredom-puff", Facial.boredom({ ...Facial.BOREDOM, side: "right", puff: Facial.PUFF }), [
      ...wearsBy("right", Facial.BOREDOM, ["peak", "puffed", "leave"]),
      ...passes(cheekPuff[1]!, "puffed", Facial.BOREDOM.intensity), ...passes(cheekPuff[2]!, "burst", Facial.BOREDOM.intensity),
      actingRests("cheekPuff", "peak"), actingRests("cheekPuff", "settle"),
      // The chest fills with the air over its own slouch.
      actingBends("chest", "flexion", "puffed", Facial.BOREDOM.chest - Facial.PUFF.chest),
      actingBends("chest", "flexion", "settle", Facial.BOREDOM.chest),
    ]),
    actingCase("facial-tearful-tremble", Facial.tearfulTremble(Facial.TEARFUL_TREMBLE), [
      ...wears(Facial.TEARFUL_TREMBLE, ["quiver1", "leave"]),
      // Every tremor has a size of its own, so the chin trembles and does not beat.
      ...Facial.TEARFUL_TREMBLE.tremors.flatMap(({ share }, i) => wears({
        channels: Facial.TEARFUL_TREMBLE.quiver, intensity: share * Facial.TEARFUL_TREMBLE.intensity,
      }, [`quiver${i + 1}`])),
      ...shuts("blink2Shut"), ...passes(gulp[2]!, "gulp2", Facial.TEARFUL_TREMBLE.intensity),
      actingRests("browInnerUp", "end"),
    ]),
    actingCase("facial-eye-roll", Facial.eyeRoll({ ...Facial.EYE_ROLL, direction: "leftToRight" }), [
      ...wearsBy("left", { ...Facial.EYE_ROLL, shape: Facial.EYE_ROLL.aside }, ["toTop"]),
      ...wears({ ...Facial.EYE_ROLL, channels: Facial.EYE_ROLL.top }, ["over"]),
      ...wearsBy("right", { ...Facial.EYE_ROLL, shape: Facial.EYE_ROLL.aside }, ["home"]),
      actingRests("eyeLookUpLeft", "end"),
      // The head leans to the side the eyes come from and is upright again at the end.
      actingPast("crown", "left", "chin", actingAt("over"), { minimum: 0.12, per: HAND_BREADTHS }),
      { type: "past", point: { type: "region", region: "crown" }, of: { type: "region", region: "chin" }, along: { x: 1, y: 0, z: 0 }, during: actingAt("end"), minimum: -SITE, maximum: SITE },
    ]),
    actingCase("facial-squint", Facial.squint(REACTIONS.squint), wears(REACTIONS.squint)),
    actingCase("facial-pout", Facial.pout(PLAYFUL_BEATS.pout), [
      ...wears(PLAYFUL_BEATS.pout), actingRests("mouthPucker", "end"),
    ]),
    actingCase("facial-tongue-out", Facial.tongueOut(PLAYFUL_BEATS.tongueOut), [
      ...wears(PLAYFUL_BEATS.tongueOut), actingRests("tongueOut", "end"),
    ]),
    actingCase("facial-wide-eyed", Facial.wideEyed(REACTIONS.wideEyed), wears(REACTIONS.wideEyed)),
    actingCase("facial-nostril-flare", Facial.nostrilFlare(REACTIONS.nostrilFlare), [
      ...wears(REACTIONS.nostrilFlare),
      actingBends("chest", "flexion", "peak", REACTIONS.nostrilFlare.chest), actingBends("chest", "flexion", "end", 0),
    ]),
    actingCase("facial-gulp", Facial.gulp({ ...Facial.GULP, dart: { ...Facial.GULP_DART, side: "left" } }), [
      ...passes(gulp[2]!, "gulp2", Facial.GULP.intensity),
      ...wearsBy("left", { ...Facial.GULP_DART, intensity: Facial.GULP.intensity }, ["gulp1", "gulp2", "gulp3"]),
      actingRests("neckTensionLeft", "end"),
      actingBends("head", "flexion", "gulp2", Facial.GULP.intensity * AutoMovieMotionHumanFaceAct.ORAL_HABIT_GULP_HEAD_DIP),
      actingBends("head", "flexion", "end", 0),
    ]),
  ];
}

/** The instants between which a beat is fully there. */
const HELD: readonly string[] = ["peak", "leave"];

/** The face of a beat shows as declared, at the share the beat states. */
function wears(
  beat: Pick<Facial.IShaped, "channels" | "intensity">, events: readonly string[] = HELD,
): readonly IMotionFeaturePromise[] {
  return facePromises(facialRecipe("beat", beat.channels), actingAt(...events), beat.intensity);
}

/** The part of a face that comes behind the rest shows as declared once it is there. */
function trails(beat: Required<Pick<Facial.IShaped, "follow" | "intensity">>): readonly IMotionFeaturePromise[] {
  return wears({ channels: beat.follow.channels, intensity: beat.intensity }, ["full", "leave"]);
}

/** The face of a beat led by one side shows as declared on each side. */
function wearsBy(
  side: AutoMovieHumanSide, beat: { readonly shape: IFacialSided; readonly intensity: number }, events: readonly string[] = HELD,
): readonly IMotionFeaturePromise[] {
  return facePromises(sidedRecipe("beat", side, beat.shape), actingAt(...events), beat.intensity);
}

/** The face is full after the seconds its rise takes. */
function comesIn({ rise }: Pick<Facial.IShaped, "rise">): IMotionFeaturePromise {
  return { type: "last", from: actingEvent("start"), to: actingEvent("peak"), minimum: rise - CLOCK, maximum: rise + CLOCK };
}

/** The ends of the rubs over the nape, in order. */
function rubbed(end: number): IMotionFeatureCase.IShare {
  return { type: "share", from: actingEvent("reached"), to: actingEvent("settle"), share: end / (2 * Facial.GESTURES.nape.count) };
}

/** Both lids are shut in a blink. */
function shuts(event: string): readonly IMotionFeaturePromise[] {
  return wears({ channels: CLOSED_LIDS, intensity: 1 }, [event]);
}

/** The mouth passes through one stage of a habit. */
function passes(
  { recipe, weight }: AutoMovieMotionHumanFaceAct.IOralHabitStage, event: string, intensity: number,
): readonly IMotionFeaturePromise[] {
  return facePromises(recipe, actingAt(event), weight * intensity);
}

/** The tension is on the face until the breath goes, the lids are shut while it runs out, and the smile follows. */
function relieved(...smiling: readonly string[]): readonly IMotionFeaturePromise[] {
  const { intensity, tension, release, channels } = Facial.RELIEF;
  return [
    ...wears({ channels: tension, intensity }, ["exhale"]),
    ...facePromises(facialRecipe("release", release), actingDuring("out", "peak"), intensity),
    ...wears({ channels, intensity }, smiling),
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
    type: "aim", bone, at: { type: "world", point: PLACE }, during: actingDuring("peak", "leave"), maximum: ANGLE,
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

const { FILM_REFINEMENT_ANGLE: ANGLE, FILM_SITE: SITE } = AutoMovieGeometryFilmToleranceOperations;

/** Seconds a clock reading may differ by. */
const CLOCK: number = Math.sqrt(Number.EPSILON);

/** The least weight of a channel that has begun to move or has not come to rest. */
const TRACE = 0.001;

/** A face of the author's own, alike on both sides. */
const SMUG_DOUBT = {
  name: "smugDoubt", channels: { browOuterUpLeft: 0.5, browOuterUpRight: 0.5, mouthPressLeft: 0.4, mouthPressRight: 0.4 },
  intensity: 1, rise: 0.3, hold: 0.8, leave: 0.4, head: { pitch: -6 },
} as const;

/** Half of a named one-sided face, under a name of the author's own. */
const HALF_WRYNESS = { ...Facial.SMIRK.wry, name: "halfWryness", intensity: 0.5 } as const;

/** A place in front of the performer at eye height. */
const PLACE: IAutoMovieVector3 = { x: 0, y: 1.6, z: 2 };

const TARGET = {
  type: "world",
  transform: { position: PLACE, rotation: { x: 0, y: 0, z: 0, w: 1 } },
} as const;
