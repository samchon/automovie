import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanHandSequencePose,
  IAutoMovieVector3,
} from "@automovie/interface";

import { FOLDED_FINGER } from "../../../internal/hand/FOLDED_FINGER";
import { posedDigit } from "../../../internal/hand/posedDigit";
import { sided } from "../../../internal/social-act/sided";
import { AutoMovieMotionHumanCoSpeech as CoSpeech } from "../../../primitives/human/authoring/gesture/AutoMovieMotionHumanCoSpeech";
import { AutoMovieMotionHumanCoSpeechTemplates as Templates } from "../../../templates/expression/expressive/AutoMovieMotionHumanCoSpeechTemplates";
import { HAND_BREADTHS, HANDS } from "../internal/bodyLengths";
import { digitPromises } from "../internal/digitPromises";
import { facePromises } from "../internal/facePromises";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import {
  actingApart, actingAt, actingBends, actingCase, actingDuring, actingEvent, actingMeets, actingMoves,
  actingOrder, actingPast, actingRises,
} from "./actingCase";

/**
 * Each gesture beside speech puts the asked hand where its meaning needs it at the
 * instant a syllable can be pinned to, and leaves the other hand at rest.
 */
export function coSpeechFeatures(): readonly IMotionFeatureCase[] {
  return [
    ...beats(), ...pointing(), ...shapes(), ...thoughts(), ...counting(), ...quoting(), ...framing(), ...pausing(),
  ];
}

/** Beats come down onto the stress, in every style, with one hand or with both. */
function beats(): readonly IMotionFeatureCase[] {
  const run = { count: 2, strike: 0.15, rise: 0.3, approach: 0.4, hold: 0.2, retract: 0.5 } as const;
  return [
    ...(["flick", "tap", "openPulse", "pinchPulse"] as const).map((style, i) => {
      const side: AutoMovieHumanSide = i % 2 === 0 ? "right" : "left";
      return actingCase(`co-speech-beat-${style}`, Templates.beatTime({
        ...run, sides: [side], style: CoSpeech.BEATS[style],
      }), [
        actingOrder("raised1", "beat1", "raised2", "beat2", "beat2Leave"),
        actingRises(sided("palm", side), "raised1", "beat1", FALLS),
        actingRises(sided("palm", side), "beat1", "raised2", { minimum: LEAST, per: HAND_BREADTHS }),
        actingRises(sided("palm", side), "raised2", "beat2", FALLS),
        rests(side, "beat1"),
        // The open pulse opens the fingers at the stress; the pinch stays closed.
        ...(style === "openPulse" ? [
          ...digitPromises(side, CoSpeech.BEATS.openPulse.raised.fingers, actingAt("raised1")),
          ...digitPromises(side, CoSpeech.BEATS.openPulse.struck.fingers, actingAt("beat1")),
        ] : []),
      ]);
    }),
    actingCase("co-speech-beat-both-hands", Templates.beatTime({
      ...run, sides: ["left", "right"], style: CoSpeech.BEATS.tap,
    }), [
      actingRises("palmLeft", "raised1", "beat1", FALLS),
      actingRises("palmRight", "raised1", "beat1", FALLS),
      actingPast("palmLeft", "left", "palmRight", actingAt("beat1"), { minimum: 1.15, per: HAND_BREADTHS }),
    ]),
    ...(["knife", "ring"] as const).map((form) => actingCase(`co-speech-chop-${form}`, Templates.emphasizingChop({
      ...run, side: "right", form, nodDegrees: 5,
    }), [
      actingOrder("raised1", "beat1", "raised2", "beat2", "beat2Leave"),
      actingRises("palmRight", "raised1", "beat1", { maximum: -0.9, per: HAND_BREADTHS }),
      // Both chops stop at one level.
      actingRises("palmRight", "beat1", "beat2", { minimum: -SITE, maximum: SITE }),
      actingBends("head", "flexion", "beat1", 5),
      actingBends("head", "flexion", "beat2", 5),
      ...(form === "ring" ? [actingMeets("indexTipRight", "thumbTipRight", actingAt("beat1", "beat2"))] : []),
      rests("right", "beat1"),
    ])),
  ];
}

/** The finger, the palm and the thumb turn to what is meant. */
function pointing(): readonly IMotionFeatureCase[] {
  const sides = [["right", -1], ["left", 1]] as const;
  return [
    ...sides.flatMap(([side, x]) => (["index", "openPalm"] as const).map((form) => {
      const tip = sided(form === "index" ? "indexTip" : "middleTip", side);
      return actingCase(`co-speech-deictic-${form}-${side}`, Templates.deictic({
        ...TIMES, form, side, stretch: 0.9, target: at({ x: 2 * x, y: 1.4, z: 2 }),
      }), [
        actingOrder("stroke", "strokeLeave"),
        // The tip is ahead of the hand on the diagonal to the target, to its own side.
        {
          type: "past", point: { type: "region", region: tip }, of: { type: "region", region: sided("wrist", side) },
          along: { x: x * Math.SQRT1_2, y: 0, z: Math.SQRT1_2 }, during: actingDuring("stroke", "strokeLeave"),
          minimum: 1.35, per: HAND_BREADTHS,
        },
        actingPast(tip, "ahead", sided("shoulder", side), actingAt("stroke"), { minimum: 1.55, per: HANDS }),
        // The arm is stretched as far as asked, from the shoulder to the wrist.
        {
          type: "apart", a: { type: "joint", bone: `${side}UpperArm` }, b: { type: "joint", bone: `${side}Hand` },
          during: actingAt("stroke"), per: { measures: ["upperArm", "forearm"] }, minimum: 0.86, maximum: 0.94,
        },
        ...(form === "openPalm" ? [
          actingPast(sided("palm", side), "above", sided("handBack", side), actingAt("stroke"), 0.01),
        ] : []),
        rests(side, "stroke"),
      ]);
    })),
    actingCase("co-speech-deictic-thumbBack", Templates.deictic({ ...TIMES, form: "thumbBack", side: "right" }), [
      actingPast("thumbTipRight", "behind", "wristRight", actingDuring("stroke", "strokeLeave"), { minimum: 0.35, per: HAND_BREADTHS }),
      actingPast("palmRight", "above", "elbowRight", actingAt("stroke"), { minimum: 0.6, per: HAND_BREADTHS }),
      rests("right", "stroke"),
    ]),
    actingCase("co-speech-deictic-self", Templates.deictic({ ...TIMES, form: "self", side: "left" }), [
      actingMeets("palmLeft", "sternum", actingDuring("stroke", "strokeLeave")),
      rests("left", "stroke"),
    ]),
    // On the heart instead of the breastbone.
    actingCase("co-speech-deictic-self-heart", Templates.deictic({ ...TIMES, form: "self", side: "right", site: "chestLeft" }), [
      actingMeets("palmRight", "chestLeft", actingDuring("stroke", "strokeLeave")), rests("right", "stroke"),
    ]),
  ];
}

/** A shown size measures what the author stated. */
function shapes(): readonly IMotionFeatureCase[] {
  return [
    // An orange between the hands, higher up, with digits of the author's own.
    actingCase("co-speech-iconic-small-ball", Templates.iconic({
      ...TIMES, shape: "sphere", metres: 0.12, at: { up: 0.4 }, fingers: ROUNDED,
    }), [
      actingApart("palmLeft", "palmRight", actingDuring("stroke", "strokeLeave"), { minimum: 0.12 - 2 * SITE, maximum: 0.12 + 2 * SITE }),
      actingPast("palmLeft", "above", "sternum", actingAt("stroke"), { minimum: 0.6, per: HAND_BREADTHS }),
      ...SIDES.flatMap((side) => digitPromises(side, ROUNDED, actingAt("stroke"))),
    ]),
    ...(["span", "sphere"] as const).map((shape) => actingCase(`co-speech-iconic-${shape}`, Templates.iconic({
      ...TIMES, shape, metres: 0.4,
    }), [
      actingApart("palmLeft", "palmRight", actingDuring("stroke", "strokeLeave"), { minimum: 0.4 - 2 * SITE, maximum: 0.4 + 2 * SITE }),
      actingPast("palmLeft", "left", "palmRight", actingAt("stroke"), 0.4 - 2 * SITE),
      // Only the ball rounds the fingers.
      ...SIDES.flatMap((side) => digitPromises(side, shape === "sphere" ? Templates.CUPPED : "saluteFlat", actingAt("stroke"))),
    ])),
    actingCase("co-speech-iconic-height", Templates.iconic({ ...TIMES, shape: "height", side: "right", metres: 1.1 }), [
      {
        type: "past", point: { type: "region", region: "palmRight" }, of: { type: "world", point: { x: 0, y: 0, z: 0 } },
        along: { x: 0, y: 1, z: 0 }, during: actingDuring("stroke", "strokeLeave"),
        minimum: 1.1 - SITE, maximum: 1.1 + SITE,
      },
      actingPast("handBackRight", "above", "palmRight", actingAt("stroke"), 0.01),
      rests("right", "stroke"),
    ]),
    actingCase("co-speech-iconic-tiny", Templates.iconic({ ...TIMES, shape: "tiny", side: "right" }), [
      actingApart("thumbTipRight", "indexTipRight", actingDuring("stroke", "strokeLeave"), { minimum: 0.05, maximum: 0.65, per: HAND_BREADTHS }),
      actingPast("palmRight", "above", "elbowRight", actingAt("stroke"), { minimum: 0.6, per: HAND_BREADTHS }),
    ]),
    actingCase("co-speech-iconic-path", Templates.iconic({
      approach: 0.5, retract: 0.5, shape: "path", side: "right", seconds: 1.2,
      // The fingertip points ahead, and the path runs in the plane across it.
      frame: { type: "world", transform: {
        position: { x: -0.2, y: 1.2, z: 0.5 }, rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
      } },
      path: { type: "polyline", points: [{ x: 0, y: 0, z: 0 }, { x: -0.15, y: 0, z: 0 }, { x: -0.15, y: 0, z: 0.15 }] },
    }), [
      actingOrder("stroke", "strokeEnd"),
      { type: "last", from: actingEvent("stroke"), to: actingEvent("strokeEnd"), minimum: 1.2 - 1e-6, maximum: 1.2 + 1e-6 },
      // Two equal legs at a right angle: their diagonal lies between the ends.
      actingMoves("indexTipRight", "stroke", "strokeEnd", {
        minimum: 0.15 * Math.SQRT2 - 2 * SITE, maximum: 0.15 * Math.SQRT2 + 2 * SITE,
      }),
    ]),
  ];
}

/** Thoughts are offered, weighed, swept away, gathered and gone through. */
function thoughts(): readonly IMotionFeatureCase[] {
  return [
    actingCase("co-speech-metaphoric-present", Templates.metaphoric({ ...TIMES, image: "present", sides: ["right"] }), [
      actingPast("palmRight", "above", "handBackRight", actingDuring("stroke", "strokeLeave"), 0.01),
      actingPast("palmRight", "ahead", "elbowRight", actingAt("stroke"), { minimum: 0.8, per: HANDS }),
      rests("right", "stroke"),
    ]),
    actingCase("co-speech-metaphoric-weigh", Templates.metaphoric({
      ...TIMES, image: "weigh", repeat: { count: 2, cycle: 0.9 }, rollDegrees: 5,
    }), [
      actingOrder("stroke", "strokeEnd", "strokeLeave"),
      actingPast("palmLeft", "above", "palmRight", actingAt("stroke"), { minimum: 0.9, per: HAND_BREADTHS }),
      // Half a weighing later the scales have turned.
      {
        type: "past", point: { type: "region", region: "palmRight" }, of: { type: "region", region: "palmLeft" },
        along: { x: 0, y: 1, z: 0 }, minimum: 0.9, per: HAND_BREADTHS,
        during: { type: "at", instants: [
          { type: "share", from: actingEvent("stroke"), to: actingEvent("strokeEnd"), share: 0.25 },
        ] },
      },
      // The head rolls to the right first and has rolled as far to the left half a weighing later.
      ...([[1 / 8, 5], [3 / 8, -5]] as const).map(([share, degrees]): IMotionFeaturePromise => ({
        type: "bend", bone: "head", axis: "abduction", since: actingEvent("start"),
        during: { type: "at", instants: [
          { type: "share", from: actingEvent("stroke"), to: actingEvent("strokeEnd"), share },
        ] },
        minimum: degrees - ANGLE, maximum: degrees + ANGLE,
      })),
    ]),
    actingCase("co-speech-metaphoric-sweep", Templates.metaphoric({ ...TIMES, image: "sweep", side: "right", move: 0.4 }), [
      actingOrder("open", "stroke", "strokeLeave"),
      outward("palmRight", "open", "stroke", -1, 2.25),
      rests("right", "stroke"),
    ]),
    actingCase("co-speech-metaphoric-gather", Templates.metaphoric({ ...TIMES, image: "gather", move: 0.5 }), [
      actingApart("palmLeft", "palmRight", actingAt("open"), { minimum: 2.35, per: HANDS }),
      actingApart("palmLeft", "palmRight", actingDuring("stroke", "strokeLeave"), { maximum: 2.75, per: HAND_BREADTHS }),
    ]),
    actingCase("co-speech-metaphoric-steps", Templates.metaphoric({
      ...TIMES, image: "steps", side: "left", count: 3, move: 0.3, rest: 0.25,
    }), [
      actingOrder("step1", "step1Leave", "step2", "step2Leave", "step3", "step3Leave"),
      ...([["step1", "step2"], ["step2", "step3"]] as const).flatMap(([from, to]) => [
        outward("palmLeft", from, to, 1, 0.9),
        // Every step stands on one level.
        actingRises("palmLeft", from, to, { minimum: -SITE, maximum: SITE }),
      ]),
      rests("left", "step3"),
    ]),
    // Five close steps, begun in front of the hand's own shoulder.
    actingCase("co-speech-metaphoric-close-steps", Templates.metaphoric({
      ...TIMES, image: "steps", side: "right", count: 5, move: 0.25, rest: 0.2, at: { out: 0.4 }, apart: 0.3,
    }), [
      actingOrder(...[1, 2, 3, 4, 5].flatMap((n) => [`step${n}`, `step${n}Leave`])),
      ...[1, 2, 3, 4].map((n) => outward("palmRight", `step${n}`, `step${n + 1}`, -1, 0.35)),
      actingPast("sternum", "left", "palmRight", actingAt("step1"), { minimum: 0.35, per: HAND_BREADTHS }),
    ]),
    actingCase("co-speech-open-palm-appeal", Templates.openPalmAppeal({ ...Templates.OPEN_PALM_APPEAL, approach: 0.5 }), [
      actingPast("palmLeft", "above", "handBackLeft", actingDuring("stroke", "strokeLeave"), 0.01),
      actingPast("palmRight", "above", "handBackRight", actingDuring("stroke", "strokeLeave"), 0.01),
      actingPast("palmLeft", "left", "palmRight", actingAt("stroke"), { minimum: 1.55, per: HANDS }),
      // The trunk leans to the listener.
      { type: "travel", measure: "floor", point: { type: "joint", bone: "neck" }, from: actingEvent("start"), to: actingEvent("stroke"), minimum: 0.35, per: HAND_BREADTHS },
      ...facePromises(Templates.OPEN_PALM_APPEAL.body.face, actingDuring("stroke", "strokeLeave")),
    ]),
    ...(["once", "twice"] as const).map((manner, i) => {
      const side: AutoMovieHumanSide = i === 0 ? "right" : "left";
      const { repeat, turnDegrees } = Templates.DISMISSALS[manner];
      const flicked: IMotionFeatureCase.IShare = {
        type: "share", from: actingEvent("stroke"), to: actingEvent("strokeEnd"), share: 1 / (2 * repeat.count),
      };
      return actingCase(`co-speech-dismiss-${manner}`, Templates.dismissiveWave({
        ...Templates.DISMISSALS[manner], side, approach: 0.35,
      }), [
        actingOrder("stroke", "strokeEnd"),
        // The fingers stand above the wrist, and hang below it when the hand has flicked.
        actingPast(sided("middleTip", side), "above", sided("wrist", side), actingAt("stroke"), { minimum: 0.6, per: HAND_BREADTHS }),
        {
          type: "past", point: { type: "region", region: sided("wrist", side) },
          of: { type: "region", region: sided("middleTip", side) }, along: { x: 0, y: 1, z: 0 }, minimum: 0.35, per: HAND_BREADTHS,
          during: { type: "at", instants: [flicked] },
        },
        // The head turns away from the hand; left is positive.
        actingBends("head", "twist", "stroke", side === "right" ? turnDegrees : -turnDegrees),
        rests(side, "stroke"),
      ]);
    }),
  ];
}

/** One more finger at each point, or one more finger touched. */
function counting(): readonly IMotionFeatureCase[] {
  const run = { ...TIMES, count: 3, move: 0.2, rest: 0.3 } as const;
  const order: IMotionFeaturePromise = actingOrder("item1", "item1Leave", "item2", "item2Leave", "item3", "item3Leave");
  return [
    actingCase("co-speech-enumerate-extend-index-first", Templates.enumerate({
      ...run, form: "extend", order: "indexFirst", side: "right",
    }), [
      order,
      ...digitPromises("right", "count1", actingAt("item1")), ...digitPromises("right", "count2", actingAt("item2")),
      ...digitPromises("right", "count3", actingAt("item3")),
      rests("right", "item1"),
    ]),
    actingCase("co-speech-enumerate-extend-thumb-first", Templates.enumerate({
      ...run, form: "extend", order: "thumbFirst", side: "left",
    }), [
      order,
      ...[1, 2, 3].flatMap((n) => digitPromises("left", fromThumb(n), actingAt(`item${n}`))),
      rests("left", "item1"),
    ]),
    // The sixth and the seventh finger are the other hand's, beside the five of the first.
    actingCase("co-speech-enumerate-extend-seven", Templates.enumerate({
      ...run, count: 7, form: "extend", order: "thumbFirst", side: "right",
    }), [
      actingOrder("item5", "item6", "item7", "item7Leave"),
      ...digitPromises("right", fromThumb(4), actingAt("item4")),
      ...digitPromises("right", fromThumb(5), actingAt("item5", "item6", "item7")),
      ...[1, 2].flatMap((n) => digitPromises("left", fromThumb(n), actingAt(`item${n + 5}`))),
      rests("left", "item4"),
      actingPast("palmLeft", "above", "elbowLeft", actingAt("item6", "item7"), { minimum: 0.6, per: HAND_BREADTHS }),
    ]),
    // The tapped hand taps the other one after its own five.
    actingCase("co-speech-enumerate-tap-six", Templates.enumerate({
      ...run, count: 6, form: "tap", order: "indexFirst", side: "left",
    }), [
      actingMeets("indexTipRight", "thumbTipLeft", actingDuring("item5", "item5Leave")),
      actingMeets("indexTipLeft", "indexTipRight", actingDuring("item6", "item6Leave")),
    ]),
    actingCase("co-speech-enumerate-tap", Templates.enumerate({
      ...run, form: "tap", order: "indexFirst", side: "left",
    }), [
      order,
      actingMeets("indexTipRight", "indexTipLeft", actingDuring("item1", "item1Leave")),
      actingMeets("indexTipRight", "middleTipLeft", actingDuring("item2", "item2Leave")),
      actingMeets("indexTipRight", "ringTipLeft", actingDuring("item3", "item3Leave")),
    ]),
    actingCase("co-speech-enumerate-tap-thumb-first", Templates.enumerate({
      ...run, count: 2, form: "tap", order: "thumbFirst", side: "right",
    }), [
      actingMeets("indexTipLeft", "thumbTipRight", actingDuring("item1", "item1Leave")),
      actingMeets("indexTipLeft", "indexTipRight", actingDuring("item2", "item2Leave")),
    ]),
  ];
}

/** Two fingers of each hand bend twice beside the head and are straight again after. */
function quoting(): readonly IMotionFeatureCase[] {
  const { bend } = Templates.AIR_QUOTES;
  const at = (share: number): IMotionFeatureCase.Span => ({
    type: "at", instants: [{ type: "share", from: actingEvent("stroke"), to: actingEvent("strokeEnd"), share }],
  });
  return [actingCase("co-speech-air-quotes", Templates.airQuotes({ ...Templates.AIR_QUOTES, approach: 0.4 }), [
    actingOrder("stroke", "strokeEnd", "strokeLeave"),
    ...(["left", "right"] as const).flatMap((side): IMotionFeaturePromise[] => [
      ...[1 / 4, 3 / 4].map((share): IMotionFeaturePromise => ({
        type: "bend", bone: `${side}IndexIntermediate`, axis: "flexion", since: actingEvent("stroke"),
        during: at(share), minimum: bend[1] - ANGLE, maximum: bend[1] + ANGLE,
      })),
      {
        type: "bend", bone: `${side}MiddleProximal`, axis: "flexion", since: actingEvent("stroke"),
        during: at(1 / 4), minimum: bend[0] - ANGLE, maximum: bend[0] + ANGLE,
      },
      {
        type: "bend", bone: `${side}IndexIntermediate`, axis: "flexion", since: actingEvent("stroke"),
        during: at(1 / 2), minimum: -ANGLE, maximum: ANGLE,
      },
      actingPast(sided("indexTip", side), "above", sided("shoulder", side), actingAt("stroke"), { minimum: 0.6, per: HAND_BREADTHS }),
    ]),
  ])];
}

/** The two sides of a frame stand as far apart as stated. */
function framing(): readonly IMotionFeatureCase[] {
  const wide = (metres: number, during: IMotionFeatureCase.Span): IMotionFeaturePromise => ({
    type: "past", point: { type: "region", region: "palmLeft" }, of: { type: "region", region: "palmRight" },
    along: { x: 1, y: 0, z: 0 }, during, minimum: metres - 2 * SITE, maximum: metres + 2 * SITE,
  });
  const { bracket, narrow, expand } = Templates.FRAMES;
  return [
    actingCase("co-speech-frame-bracket", Templates.framing({ ...bracket, approach: 0.4 }), [
      wide(bracket.metres, actingDuring("stroke", "strokeLeave")),
    ]),
    ...([["narrow", narrow], ["expand", expand]] as const).map(([name, frame]) =>
      actingCase(`co-speech-frame-${name}`, Templates.framing({ ...frame, approach: 0.4 }), [
        actingOrder("open", "stroke", "strokeLeave"),
        wide(frame.from, actingAt("open")), wide(frame.to, actingDuring("stroke", "strokeLeave")),
      ])),
    actingCase("co-speech-frame-partition", Templates.framing({ ...TIMES, form: "partition", first: "left", move: 0.4 }), [
      rests("left", "open"),
      actingPast("palmLeft", "above", "elbowLeft", actingAt("open"), 0),
      actingPast("palmLeft", "left", "palmRight", actingAt("stroke"), { minimum: 1.55, per: HANDS }),
      // The first side stays while the second is set.
      actingMoves("palmLeft", "open", "stroke", { maximum: SITE }),
      actingRises("palmRight", "open", "stroke", { minimum: 0.8, per: HANDS }),
    ]),
  ];
}

/** The hand that asks for a moment stands upright. */
function pausing(): readonly IMotionFeatureCase[] {
  return [
    actingCase("co-speech-pause-palm", Templates.pausingHand({ ...TIMES, side: "right", form: "palm" }), [
      actingPast("palmRight", "ahead", "handBackRight", actingDuring("stroke", "strokeLeave"), 0.01),
      actingPast("middleTipRight", "above", "wristRight", actingAt("stroke"), { minimum: 0.9, per: HAND_BREADTHS }),
      rests("right", "stroke"),
    ]),
    actingCase("co-speech-pause-finger", Templates.pausingHand({ ...TIMES, side: "left", form: "finger" }), [
      actingPast("indexTipLeft", "above", "wristLeft", actingDuring("stroke", "strokeLeave"), { minimum: 1.35, per: HAND_BREADTHS }),
      ...digitPromises("left", "count1", actingAt("stroke")),
      rests("left", "stroke"),
    ]),
  ];
}

/** The other hand has not left its place since the play began. */
function rests(side: AutoMovieHumanSide, event: string): IMotionFeaturePromise {
  return actingMoves(side === "left" ? "palmRight" : "palmLeft", "start", event, { maximum: 0.65, per: HAND_BREADTHS });
}

/** A hand goes at least so many of its breadths to one side between two instants; the performer's left is 1. */
function outward(
  region: "palmLeft" | "palmRight", from: string, to: string, way: 1 | -1, breadths: number,
): IMotionFeaturePromise {
  return {
    type: "travel", along: { x: way, y: 0, z: 0 }, point: { type: "region", region },
    from: actingEvent(from), to: actingEvent(to), minimum: breadths, per: HAND_BREADTHS,
  };
}

/** The fingers of a hand that counts from the thumb: the first of them straight, the rest in the palm. */
function fromThumb(count: number): readonly IAutoMovieMotionHumanHandSequencePose[] {
  return (["index", "middle", "ring", "little"] as const).map((digit, i) =>
    posedDigit(digit, i < count - 1 ? [0, 0, 0] : FOLDED_FINGER));
}

/** Fingers round something the size of an orange. */
const ROUNDED: readonly IAutoMovieMotionHumanHandSequencePose[] = [
  posedDigit("thumb", [20, 25, 25]), posedDigit("index", [35, 50, 30]), posedDigit("middle", [35, 50, 30]),
  posedDigit("ring", [35, 50, 30]), posedDigit("little", [35, 50, 30]),
];

function at(position: IAutoMovieVector3): IAutoMovieMotionFrameTarget {
  return { type: "world", transform: { position, rotation: { x: 0, y: 0, z: 0, w: 1 } } };
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/** The times of a gesture whose preset states none. */
const TIMES = { approach: 0.5, hold: 0.5, retract: 0.5 } as const;

/** The least a hand comes down for a beat to be seen, in breadths of the hand. */
const LEAST = 0.3;
const FALLS = { maximum: -LEAST, per: HAND_BREADTHS } as const;
const { FILM_SITE: SITE, FILM_REFINEMENT_ANGLE: ANGLE } = AutoMovieGeometryFilmToleranceOperations;
