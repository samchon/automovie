import type { AutoMovieBodySide } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { here } from "../../../internal/test/here";
import { onPart } from "../../../internal/statement/onPart";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { AutoMovieMotionSign } from "../../../templates/expression/expressive/AutoMovieMotionSign";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { outOf } from "../../../internal/whole-body/outOf";
import { AXES } from "./AXES";
import { BEGIN } from "./BEGIN";
import { bodySeen } from "./bodySeen";
import type { IStagedCase } from "./IStagedCase";
import type { fingerBends } from "./fingerBends";
import { handAt } from "./handAt";
import { handCase } from "./handCase";
import { limbs } from "./limbs";
import { signCase } from "./signCase";
import { standingCase } from "./standingCase";
import { promised } from "./promised";

/**
 * Gestures beside speech: beats on a stress, a finger at what is meant, sizes shown true to
 * scale, thoughts that are offered, weighed and swept away, points counted on the fingers,
 * marks of quotation, frames and a hand that asks for a moment.
 *
 * All places, degrees and seconds are chosen.
 */
export function coSpeechCases(): readonly IStagedCase[] {
  return [...beats(), ...pointing(), ...shapes(), ...thoughts(), ...counting(), ...framing(), ...asking()];
}

/** The hand strikes twice, and the head goes down with a chop. */
function beats(): readonly IStagedCase[] {
  return [
    signCase("co-speech-beat-flick", "beat"), signCase("co-speech-beat-tap", "beatDown", { side: "left" }), signCase("co-speech-beat-openPulse", "beatOpen"), signCase("co-speech-beat-pinchPulse", "beatPinched", { side: "left" }),
    signCase("co-speech-beat-both-hands", "beatDown", { both: true }), signCase("co-speech-chop-knife", "chop"), signCase("co-speech-chop-ring", "chopPinched"),
  ];
}

function pointing(): readonly IStagedCase[] {
  return [
    ...(["right", "left"] as const).flatMap((side) => ([["index", "index"], ["openPalm", "palm"]] as const).map(([form, by]) => standingCase(`co-speech-deictic-${form}-${side}`, 2.1, () => [
      AutoMovieMotionSign.point({
        id: "gesture", location: here(), from: BEGIN, body: "a", side, toward: worldAt({ x: 2 * outOf(side), y: 1.4, z: 2 }),
        arrives: 0.5, lasts: 0.5, back: 0.5, within: { aim: 3 }, ...(by === "palm" ? { with: by, palmUp: { shift: AXES.up, within: 45 } } : { with: by }), stood: STAGE_START,
      }),
      bodySeen.past(`${side}Palm`, onPart("a"), AXES.up, "gesture/stroke0", { least: limbs.arm(0.345) }),
    ]))),
    // Oneself is the breastbone or the heart.
    signCase("co-speech-deictic-self", "pointAtSelf", { side: "left" }), signCase("co-speech-deictic-self-heart", "handOnHeart"),
    // The thumb points over the shoulder.
    signCase("co-speech-deictic-thumbBack", "pointBehind", {
      also: [promised("the thumb points back", here(), at("gesture/shown"), { type: "angle", a: { type: "world" }, axisA: AXES.back, b: onPart("a", "rightThumbTip"), axisB: AXES.up }, { most: 60 })],
    }),
  ];
}

/** Both palms show how large something is. */
function sized(name: string, { metres, to, fingers = "flat" }: { readonly metres: number; readonly to?: number; readonly fingers?: AutoMovieMotionSign.ISize["fingers"] }): IStagedCase {
  return standingCase(`co-speech-${name}`, to === undefined ? 2.1 : 2.5, () => [
    AutoMovieMotionSign.size({
      metres, ...(to === undefined ? {} : { to: { metres: to, arrives: 0.4 } }), fingers,
      place: { up: -0.09, ahead: 0.5 }, arrives: 0.5, lasts: 0.5, back: 0.5, id: "gesture", location: here(), from: BEGIN, body: "a", stood: STAGE_START,
    }),
  ]);
}

function shapes(): readonly IStagedCase[] {
  return [
    sized("iconic-small-ball", { metres: 0.12, fingers: "rounded" }), sized("iconic-span", { metres: 0.4 }), sized("iconic-sphere", { metres: 0.4, fingers: "cupped" }),
    handCase("co-speech-iconic-height", { strokes: [{ ...STANDS, hands: { right: { fingers: FINGERS.flat, at: { from: "world", out: limbs.leg(0.247), up: limbs.leg(1.183), ahead: limbs.leg(0.28), fingers: AXES.ahead, palm: AXES.down } } } }] }),
    signCase("co-speech-iconic-tiny", "tiny", {
      also: [bodySeen.apart("rightIndexTip", "rightThumbTip", "gesture/shown", { least: limbs.arm(0.007), most: limbs.arm(0.094) })],
    }),
    // The fingertip draws a corner in the air.
    handCase("co-speech-iconic-path", {
      strokes: [[0.2, 1.2, 0.5], [0.35, 1.2, 0.6], [0.35, 1.35, 0.6]].map(([out, up, arrives]): handCase.IStroke => ({
        arrives: arrives!, hands: { right: { fingers: FINGERS.one, at: { from: "world", surface: "IndexTip", out: out!, up: up!, ahead: 0.5, fingers: AXES.ahead, palm: AXES.down } } },
      })) as [handCase.IStroke, ...handCase.IStroke[]],
    }),
  ];
}

function thoughts(): readonly IStagedCase[] {
  const steps = (count: number, from: number, apart: number, move: number, rest: number, side: AutoMovieBodySide): handCase.IShown["strokes"] => {
    const [first, ...others] = Array.from({ length: count }, (_, index): handCase.IStroke => ({
      arrives: index === 0 ? 0.5 : move, lasts: rest,
      hands: { [side]: { fingers: FINGERS.flat, at: { ...limbs.reach(from + index * apart, -0.16, 0.47), fingers: { x: 0, y: 0.15, z: 1 }, palm: handAt.INWARD } } },
    }));
    return [first!, ...others];
  };
  return [
    signCase("co-speech-metaphoric-present", "present"), signCase("co-speech-metaphoric-weigh", "weigh"), signCase("co-speech-metaphoric-sweep", "sweepAside"), signCase("co-speech-metaphoric-gather", "gather"),
    handCase("co-speech-metaphoric-steps", { strokes: steps(3, -0.07, 0.2, 0.3, 0.25, "left") }),
    handCase("co-speech-metaphoric-close-steps", { strokes: steps(5, 0.12, 0.09, 0.25, 0.2, "right") }),
    // The trunk leans to the listener and carries the hands along.
    signCase("co-speech-open-palm-appeal", "appeal"),
    // The hand flicks down and out, and the head turns away from it.
    signCase("co-speech-dismiss-once", "dismiss"), signCase("co-speech-dismiss-twice", "dismiss", { side: "left", times: { passes: 2, cycle: 0.35 } }),
  ];
}

/** One more finger at each point, or one more finger that is touched. */
function counting(): readonly IStagedCase[] {
  const FROM_THUMB = [FINGERS.thumbUp, FINGERS.gun, FINGERS.thumbAndTwo, FINGERS.thumbAndThree, FINGERS.five] as const;
  const up: handAt.IPlace = { ...limbs.reach(0.276, 0.155, 0.431), fingers: { x: 0, y: 1, z: 0.2 }, palm: { x: -0.6, y: 0, z: -1 } };
  const counted = (side: AutoMovieBodySide, shapesOf: readonly fingerBends.IFingers[]): readonly handCase.IStroke[] =>
    shapesOf.map((fingers) => ({ arrives: 0.2, lasts: 0.3, hands: { [side]: { fingers, at: up } } }));
  const begun = ([first, ...others]: readonly handCase.IStroke[]): handCase.IShown["strokes"] => [{ ...first!, arrives: 0.5 }, ...others];
  /** The index of the other hand comes to the tips of the counted one in turn. */
  const tapped = (side: AutoMovieBodySide, digits: readonly string[]): readonly handCase.IStroke[] => {
    const other: AutoMovieBodySide = otherOf(side);
    return digits.map((digit) => ({
      arrives: 0.2, lasts: 0.3, meets: [[`${other}IndexTip`, onPart("a", `${side}${digit}Tip`)]],
      hands: {
        [side]: { fingers: FINGERS.five, at: { ...limbs.reach(0.103, -0.052, 0.448), fingers: { x: -0.8, y: 0.5, z: 0.6 }, palm: { x: -0.2, y: 0.6, z: -1 } } },
        [other]: { fingers: FINGERS.one },
      },
    }));
  };
  const open: handCase.IHand = { fingers: FINGERS.five, at: up };
  return [
    handCase("co-speech-enumerate-extend-index-first", { strokes: begun(counted("right", [FINGERS.one, FINGERS.two, FINGERS.three])) }),
    handCase("co-speech-enumerate-extend-thumb-first", { strokes: begun(counted("left", FROM_THUMB.slice(0, 3))) }),
    // The open hand of five stays up beside the sixth and the seventh finger of the other one.
    handCase("co-speech-enumerate-extend-seven", {
      strokes: begun([
        ...counted("right", FROM_THUMB),
        ...counted("left", FROM_THUMB.slice(0, 2)).map((stroke) => ({ ...stroke, hands: { ...stroke.hands, right: open } })),
      ]),
    }),
    handCase("co-speech-enumerate-tap", { strokes: begun(tapped("left", ["Index", "Middle", "Ring"])) }),
    handCase("co-speech-enumerate-tap-thumb-first", { strokes: begun(tapped("right", ["Thumb", "Index"])) }),
    // After its own five the counted hand taps the other one.
    handCase("co-speech-enumerate-tap-six", {
      strokes: begun([...tapped("left", ["Index", "Middle", "Ring", "Little", "Thumb"]), ...tapped("right", ["Index"]).map((stroke) => ({ ...stroke, arrives: 0.5 }))]),
    }),
  ];
}

function framing(): readonly IStagedCase[] {
  const side: handCase.IHand = { fingers: FINGERS.flat, at: { ...limbs.reach(0.38, -0.16, 0.5), fingers: { x: 0, y: 0.1, z: 1 }, palm: handAt.INWARD } };
  return [
    sized("frame-bracket", { metres: 0.3 }), sized("frame-narrow", { metres: 0.45, to: 0.12 }), sized("frame-expand", { metres: 0.12, to: 0.45 }),
    // One side is set and stays while the other one is set.
    handCase("co-speech-frame-partition", { strokes: [{ arrives: 0.5, lasts: 0.1, hands: { left: side } }, { arrives: 0.4, lasts: 0.5, hands: { left: side, right: side } }] }),
  ];
}

/** Marks of quotation, and a hand that asks for a moment. */
function asking(): readonly IStagedCase[] {
  return [signCase("co-speech-air-quotes", "quote"), signCase("co-speech-pause-palm", "askMoment"), signCase("co-speech-pause-finger", "askMomentFinger", { side: "left" })];
}

/** Seconds of a gesture that is shown once. */
const STANDS = { arrives: 0.5, lasts: 0.5 } as const;
