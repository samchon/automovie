import type { AutoMovieHumanSide, IAutoMovieFrameBody } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { here } from "../../../internal/test/here";
import { onPart } from "../../../internal/statement/onPart";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import type { fingerBends } from "./fingerBends";
import type { handAt } from "./handAt";
import { handCase } from "./handCase";
import { onSides } from "./onSides";
import { playRows } from "./playRows";
import { promised } from "./promised";
import { touchCase } from "./touchCase";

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

function beats(): readonly IStagedCase[] {
  const styles = {
    flick: [
      { fingers: FINGERS.eased, at: { out: 0.13, up: -0.08, ahead: 0.27, fingers: { x: -0.3, y: 0.5, z: 1 }, palm: { x: -1, y: 0.4, z: 0 } } },
      { at: { out: 0.14, up: -0.12, ahead: 0.29, fingers: { x: -0.2, y: -0.3, z: 1 }, palm: { x: -1, y: 0.4, z: 0 } } },
    ],
    tap: [
      { fingers: FINGERS.eased, at: { out: 0.13, up: -0.06, ahead: 0.27, fingers: { x: -0.3, y: 0, z: 1 }, palm: { x: -1, y: -0.6, z: 0 } } },
      { at: { out: 0.13, up: -0.14, ahead: 0.27, fingers: { x: -0.3, y: 0, z: 1 }, palm: { x: -1, y: -0.6, z: 0 } } },
    ],
    // The fingers open at the stress.
    openPulse: [
      { fingers: FINGERS.rounded, at: { out: 0.13, up: -0.08, ahead: 0.26, fingers: { x: -0.4, y: 0.2, z: 1 }, palm: { x: -0.5, y: 1, z: 0 } } },
      { fingers: FINGERS.five, at: { out: 0.16, up: -0.12, ahead: 0.29, fingers: { x: 0, y: 0.1, z: 1 }, palm: { x: -0.2, y: 1, z: 0 } } },
    ],
  } as const satisfies Record<string, IBeat>;
  return [
    ...([["flick", "right"], ["tap", "left"], ["openPulse", "right"]] as const).map(([style, side]) => handCase(`co-speech-beat-${style}`, { strokes: beaten([side], styles[style]) })),
    handCase("co-speech-beat-pinchPulse", {
      strokes: beaten(["left"], [
        { fingers: FINGERS.ring, at: { out: 0.11, up: -0.04, ahead: 0.27, fingers: { x: -0.3, y: 0.6, z: 1 }, palm: { x: -0.4, y: -0.3, z: 1 } } },
        { at: { out: 0.11, up: -0.1, ahead: 0.3, fingers: { x: -0.3, y: 0.2, z: 1 }, palm: { x: -0.4, y: -0.8, z: 1 } } },
      ], ringed("left")),
    }),
    handCase("co-speech-beat-both-hands", { strokes: beaten(["left", "right"], styles.tap) }),
    // The head goes down with the chops.
    handCase("co-speech-chop-knife", {
      wears: { "head.flexion": 5 },
      strokes: beaten(["right"], [
        { fingers: FINGERS.flat, at: { out: 0.09, up: 0.04, ahead: 0.25, fingers: { x: 0, y: 0.7, z: 1 }, palm: { x: -1, y: 0, z: 0 } } },
        { at: { out: 0.09, up: -0.12, ahead: 0.29, fingers: { x: 0, y: 0, z: 1 }, palm: { x: -1, y: 0, z: 0 } } },
      ]),
    }),
    handCase("co-speech-chop-ring", {
      wears: { "head.flexion": 5 },
      strokes: beaten(["right"], [
        { fingers: FINGERS.ring, at: { out: 0.09, up: 0.07, ahead: 0.25, fingers: { x: -0.2, y: 0.8, z: 1 }, palm: { x: -0.6, y: 0, z: 1 } } },
        { at: { out: 0.09, up: -0.07, ahead: 0.3, fingers: { x: -0.2, y: 0.2, z: 1 }, palm: { x: -0.6, y: -1, z: 0.6 } } },
      ], ringed("right")),
    }),
  ];
}

type IBeat = readonly [raised: handCase.IHand, struck: handCase.IHand];

/** Two beats: raised, struck, raised and struck. The last one stands a little. */
function beaten(sides: readonly AutoMovieHumanSide[], [raised, struck]: IBeat, meets: handCase.IStroke["meets"] = []): handCase.IShown["strokes"] {
  return [
    { arrives: 0.4, hands: onSides(raised, sides), meets }, { arrives: 0.15, hands: onSides(struck, sides), meets },
    { arrives: 0.3, hands: onSides(raised, sides), meets }, { arrives: 0.15, lasts: 0.2, hands: onSides(struck, sides), meets },
  ];
}

function pointing(): readonly IStagedCase[] {
  return [
    ...(["right", "left"] as const).flatMap((side) => (["index", "openPalm"] as const).map((form) => {
      const palm: IAutoMovieFrameBody = onPart("a", `${side}Palm`);
      const target = worldAt({ x: side === "left" ? 2 : -2, y: 1.4, z: 2 });
      return handCase(`co-speech-deictic-${form}-${side}`, {
        strokes: [{ ...STANDS, hands: { [side]: { fingers: form === "index" ? FINGERS.one : FINGERS.five } } }],
        aims: [
          form === "index" ? { frame: onPart("a", `${side}IndexTip`), axis: UP, toward: target, within: 3, arrives: 0.5 } : { frame: palm, axis: AHEAD, toward: target, within: 3, arrives: 0.5 },
          // An open palm is turned up, as far as the arm allows.
          ...(form === "index" ? [] : [{ frame: palm, axis: UP, toward: worldAt({ x: 0, y: 1000, z: 0 }), within: 45, arrives: 0.5 }]),
        ],
        also: [promised("the arm is raised", here(), at("gesture/stroke0"), { type: "distance", from: onPart("a"), to: palm, along: UP }, { least: 0.2 })],
      });
    })),
    // Oneself is the breastbone or the heart.
    touchCase("co-speech-deictic-self", { touches: [{ ...STANDS, ends: [["leftPalm", "sternum"]], fingers: { left: FINGERS.eased } }] }),
    touchCase("co-speech-deictic-self-heart", { touches: [{ ...STANDS, ends: [["rightPalm", "leftChest"]], fingers: { right: FINGERS.eased } }] }),
    // The thumb points over the shoulder.
    handCase("co-speech-deictic-thumbBack", {
      strokes: [{ ...STANDS, hands: { right: { fingers: FINGERS.thumbUp, at: { out: 0.24, up: 0.2, ahead: 0.15, fingers: UP, palm: INWARD } } } }],
      also: [promised("the thumb points back", here(), at("gesture/stroke0"), { type: "angle", a: { type: "world" }, axisA: BACK, b: onPart("a", "rightThumbTip"), axisB: UP }, { most: 60 })],
    }),
  ];
}

function shapes(): readonly IStagedCase[] {
  return [
    // An orange, higher up.
    handCase("co-speech-iconic-small-ball", { strokes: [{ ...STANDS, hands: apart(0.12, FINGERS.rounded, 0.1) }] }),
    handCase("co-speech-iconic-span", { strokes: [{ ...STANDS, hands: apart(0.4, FINGERS.flat) }] }),
    handCase("co-speech-iconic-sphere", { strokes: [{ ...STANDS, hands: apart(0.4, FINGERS.cupped) }] }),
    handCase("co-speech-iconic-height", { strokes: [{ ...STANDS, hands: { right: { fingers: FINGERS.flat, at: { from: "world", out: 0.23, up: 1.1, ahead: 0.26, fingers: AHEAD, palm: DOWN } } } }] }),
    handCase("co-speech-iconic-tiny", {
      strokes: [{ ...STANDS, hands: { right: { fingers: FINGERS.pinched, at: { out: 0.11, up: 0.09, ahead: 0.29, fingers: { x: -0.3, y: 1, z: 0.4 }, palm: { x: -1, y: 0, z: 0.4 } } } } }],
      also: [promised("a small gap is left", here(), at("gesture/stroke0"), { type: "distance", from: onPart("a", "rightThumbTip"), to: onPart("a", "rightIndexTip") }, { least: 0.004, most: 0.055 })],
    }),
    // The fingertip draws a corner in the air.
    handCase("co-speech-iconic-path", {
      strokes: [[0.2, 1.2, 0.5], [0.35, 1.2, 0.6], [0.35, 1.35, 0.6]].map(([out, up, arrives]): handCase.IStroke => ({
        arrives: arrives!, hands: { right: { fingers: FINGERS.one, at: { from: "world", surface: "IndexTip", out: out!, up: up!, ahead: 0.5, fingers: AHEAD, palm: DOWN } } },
      })) as [handCase.IStroke, ...handCase.IStroke[]],
    }),
  ];
}

function thoughts(): readonly IStagedCase[] {
  const [high, low] = [0.03, -0.12].map((up): handAt.IPlace => ({ out: 0.22, up, ahead: 0.26, fingers: { x: 0.2, y: 0.1, z: 1 }, palm: UP })) as [handAt.IPlace, handAt.IPlace];
  const weighed = (arrives: number, left: handAt.IPlace, right: handAt.IPlace): handCase.IStroke => ({ arrives, hands: { left: { at: left, fingers: FINGERS.five }, right: { at: right, fingers: FINGERS.five } } });
  const steps = (count: number, from: number, apart: number, move: number, rest: number, side: AutoMovieHumanSide): handCase.IShown["strokes"] => {
    const [first, ...others] = Array.from({ length: count }, (_, index): handCase.IStroke => ({
      arrives: index === 0 ? 0.5 : move, lasts: rest,
      hands: { [side]: { fingers: FINGERS.flat, at: { out: from + index * apart, up: -0.09, ahead: 0.27, fingers: { x: 0, y: 0.15, z: 1 }, palm: INWARD } } },
    }));
    return [first!, ...others];
  };
  return [
    handCase("co-speech-metaphoric-present", {
      strokes: [{ ...STANDS, hands: { right: { fingers: FINGERS.five, at: { out: 0.16, up: -0.09, ahead: 0.3, fingers: { x: 0.1, y: 0.1, z: 1 }, palm: { x: -0.2, y: 1, z: 0 } } } } }],
    }),
    // The head rolls to the right first.
    handCase("co-speech-metaphoric-weigh", {
      strokes: [weighed(0.5, high, low), weighed(0.45, low, high), weighed(0.45, high, low), weighed(0.45, low, high), { ...weighed(0.45, high, low), lasts: 0.5 }],
      also: [playRows("rolls", 0.8, [
        [0, { "head.abduction": 0 }], ...[5, -5, 5, -5].map((degrees, index): playRows.IRow => [index === 0 ? 0.225 : 0.45, { "head.abduction": degrees }]), [0.225, { "head.abduction": 0 }],
      ])],
    }),
    handCase("co-speech-metaphoric-sweep", {
      strokes: [
        { arrives: 0.5, hands: { right: { fingers: FINGERS.flat, at: { out: 0.02, up: -0.05, ahead: 0.26, fingers: { x: -0.5, y: 0.2, z: 1 }, palm: { x: 1, y: 0, z: 0.4 } } } } },
        { arrives: 0.4, lasts: 0.5, hands: { right: { at: { out: 0.31, up: -0.07, ahead: 0.23, fingers: { x: 0.6, y: 0, z: 1 }, palm: { x: 1, y: -0.3, z: 0 } } } } },
      ],
    }),
    handCase("co-speech-metaphoric-gather", {
      strokes: [
        { arrives: 0.5, hands: onSides({ fingers: FINGERS.five, at: { out: 0.31, up: -0.03, ahead: 0.25, fingers: { x: 0.3, y: 0.2, z: 1 }, palm: { x: -1, y: 0.2, z: 0.2 } } }) },
        { arrives: 0.5, lasts: 0.5, hands: onSides({ fingers: FINGERS.cupped, at: { out: 0.07, up: -0.05, ahead: 0.27, fingers: { x: 0, y: 0.2, z: 1 }, palm: { x: -1, y: 0.2, z: 0 } } }) },
      ],
    }),
    handCase("co-speech-metaphoric-steps", { strokes: steps(3, -0.04, 0.12, 0.3, 0.25, "left") }),
    handCase("co-speech-metaphoric-close-steps", { strokes: steps(5, 0.07, 0.05, 0.25, 0.2, "right") }),
    // The trunk leans to the listener and carries the hands along.
    handCase("co-speech-open-palm-appeal", {
      wears: { "chest.flexion": 8, browInnerUp: 0.4 },
      strokes: [{ arrives: 0.5, lasts: 0.8, hands: onSides({ fingers: FINGERS.five, at: { out: 0.22, up: -0.09, ahead: 0.3, fingers: { x: 0.15, y: 0.1, z: 1 }, palm: { x: -0.15, y: 1, z: 0 } } }) }],
    }),
    // The hand flicks down and out, and the head turns away from it.
    ...([["once", "right", 1, 0.45, 10], ["twice", "left", 2, 0.35, -15]] as const).map(([manner, side, count, cycle, twist]) => {
      const up: handCase.IStroke = { arrives: cycle / 2, hands: { [side]: { fingers: FINGERS.eased, at: { out: 0.14, up: 0.09, ahead: 0.21, fingers: { x: -0.2, y: 0.9, z: 0.6 }, palm: { x: -0.3, y: -0.4, z: -1 } } } } };
      const flicked: handCase.IStroke = { arrives: cycle / 2, hands: { [side]: { at: { out: 0.23, up: 0, ahead: 0.3, fingers: { x: 0.3, y: -0.7, z: 1 }, palm: { x: 0, y: -1, z: -0.7 } } } } };
      return handCase(`co-speech-dismiss-${manner}`, {
        wears: { "head.twist": twist }, strokes: [{ ...up, arrives: 0.35 }, ...Array.from({ length: count }, () => [flicked, up]).flat()],
      });
    }),
  ];
}

/** One more finger at each point, or one more finger that is touched. */
function counting(): readonly IStagedCase[] {
  const FROM_THUMB = [FINGERS.thumbUp, FINGERS.gun, FINGERS.thumbAndTwo, FINGERS.thumbAndThree, FINGERS.five] as const;
  const up: handAt.IPlace = { out: 0.16, up: 0.09, ahead: 0.25, fingers: { x: 0, y: 1, z: 0.2 }, palm: { x: -0.6, y: 0, z: -1 } };
  const counted = (side: AutoMovieHumanSide, shapesOf: readonly fingerBends.IFingers[]): readonly handCase.IStroke[] =>
    shapesOf.map((fingers) => ({ arrives: 0.2, lasts: 0.3, hands: { [side]: { fingers, at: up } } }));
  const begun = ([first, ...others]: readonly handCase.IStroke[]): handCase.IShown["strokes"] => [{ ...first!, arrives: 0.5 }, ...others];
  /** The index of the other hand comes to the tips of the counted one in turn. */
  const tapped = (side: AutoMovieHumanSide, digits: readonly string[]): readonly handCase.IStroke[] => {
    const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
    return digits.map((digit) => ({
      arrives: 0.2, lasts: 0.3, meets: [[`${other}IndexTip`, onPart("a", `${side}${digit}Tip`)]],
      hands: {
        [side]: { fingers: FINGERS.five, at: { out: 0.06, up: -0.03, ahead: 0.26, fingers: { x: -0.8, y: 0.5, z: 0.6 }, palm: { x: -0.2, y: 0.6, z: -1 } } },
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
  const side: handCase.IHand = { fingers: FINGERS.flat, at: { out: 0.22, up: -0.09, ahead: 0.29, fingers: { x: 0, y: 0.1, z: 1 }, palm: INWARD } };
  return [
    handCase("co-speech-frame-bracket", { strokes: [{ arrives: 0.4, lasts: 0.4, hands: apart(0.3, FINGERS.flat) }] }),
    ...([["narrow", 0.45, 0.12], ["expand", 0.12, 0.45]] as const).map(([name, from, to]) =>
      handCase(`co-speech-frame-${name}`, { strokes: [{ arrives: 0.4, hands: apart(from, FINGERS.flat) }, { arrives: 0.4, lasts: 0.4, hands: apart(to, FINGERS.flat) }] })),
    // One side is set and stays while the other one is set.
    handCase("co-speech-frame-partition", { strokes: [{ arrives: 0.5, lasts: 0.1, hands: { left: side } }, { arrives: 0.4, lasts: 0.5, hands: { left: side, right: side } }] }),
  ];
}

/** Marks of quotation, and a hand that asks for a moment. */
function asking(): readonly IStagedCase[] {
  const place: handAt.IPlace = { out: 0.2, up: 0.2, ahead: 0.18, fingers: UP, palm: AHEAD };
  const quoted = (arrives: number, bent: boolean): handCase.IStroke =>
    ({ arrives, hands: onSides({ at: place, fingers: bent ? { ...FINGERS.two, Index: [40, 75, 40, 6], Middle: [40, 75, 40, -6] } : FINGERS.two }) });
  return [
    handCase("co-speech-air-quotes", { strokes: [quoted(0.4, false), quoted(0.18, true), quoted(0.18, false), quoted(0.18, true), { ...quoted(0.18, false), lasts: 0.15 }] }),
    handCase("co-speech-pause-palm", { strokes: [{ ...STANDS, hands: { right: { fingers: FINGERS.eased, at: { out: 0.14, up: 0, ahead: 0.3, fingers: { x: -0.1, y: 1, z: 0.4 }, palm: { x: 0, y: -0.3, z: 1 } } } } }] }),
    handCase("co-speech-pause-finger", { strokes: [{ ...STANDS, hands: { left: { fingers: FINGERS.one, at: { out: 0.16, up: 0.13, ahead: 0.23, fingers: { x: 0, y: 1, z: 0.1 }, palm: { x: -0.4, y: 0, z: 1 } } } } }] }),
  ];
}

/** Both palms look at each other, some metres apart. */
function apart(metres: number, fingers: fingerBends.IFingers, up: number = -0.05): handCase.IStroke["hands"] {
  return onSides({ fingers, at: { out: metres / 2, up, ahead: 0.29, fingers: { x: 0, y: 0.25, z: 1 }, palm: INWARD } });
}

/** The index closes the ring with the thumb. */
function ringed(side: AutoMovieHumanSide): handCase.IStroke["meets"] {
  return [[`${side}IndexTip`, onPart("a", `${side}ThumbTip`)]];
}

const UP = { x: 0, y: 1, z: 0 };
const DOWN = { x: 0, y: -1, z: 0 };
const AHEAD = { x: 0, y: 0, z: 1 };
const BACK = { x: 0, y: 0, z: -1 };

/** To the other hand. */
const INWARD = { x: -1, y: 0, z: 0 };

/** Seconds of a gesture that is shown once. */
const STANDS = { arrives: 0.5, lasts: 0.5 } as const;
