import type { IAutoMovieStagingGroup } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import { eyesOn } from "./eyesOn";
import { gulpRows } from "./gulpRows";
import { handCase } from "./handCase";
import { pair } from "./pair";
import { playRows } from "./playRows";
import { promised } from "./promised";
import { standingCase } from "./standingCase";
import { swung } from "./swung";
import { tilted } from "../../../internal/whole-body/tilted";
import { touchCase } from "./touchCase";

/**
 * A face comes, stays and goes. A part of it may come after the rest and leave after it, such
 * as the cheeks after the corners of the mouth. Head, chest and eyes go with it, lids blink
 * within it, and a channel that it does not name stays at rest.
 *
 * All weights, degrees and seconds are chosen.
 *
 * @todo Shoulders that rise with a fright, a pain or a breath wait for a joint of the girdle.
 */
export function facialCases(): readonly IStagedCase[] {
  return [
    face("joy-genuine", GENUINE),
    face("joy-polite", { intensity: 0.75, times: [0.3, 1.5, 0.5], shows: { ...pair({ mouthSmile: 0.55, cheekSquint: 0.05 }), mouthClose: 0.4 }, spares: ["eyeSquintLeft"] }),
    face("joy-grin", {
      intensity: 0.75, times: [0.3, 1.5, 0.7], shows: { ...pair({ mouthSmile: 0.9, mouthUpperUp: 0.25 }), jawOpen: 0.28 }, turns: { "head.flexion": -4, "chest.flexion": -2 },
      follow: { lag: 0.04, linger: 0.12, shows: pair({ cheekSquint: 0.8, eyeSquint: 0.55 }) },
    }),
    face("joy-warm", {
      intensity: 0.75, times: [0.4, 1.5, 0.8], shows: { ...pair({ mouthSmile: 0.4 }), mouthClose: 0.2 }, spares: ["jawOpen"],
      follow: { lag: 0.06, linger: 0.12, shows: pair({ cheekSquint: 0.3, eyeSquint: 0.2 }) },
    }),
    // Two faces without a name.
    face("show", { intensity: 1, times: [0.3, 0.8, 0.4], shows: pair({ browOuterUp: 0.5, mouthPress: 0.4 }), turns: { "head.flexion": -6 }, spares: ["jawOpen"] }),
    face("show-sided", { ...smirk("Right", "Left", "eyeSquint"), intensity: 0.5, spares: ["mouthDimpleLeft"] }),
    face("smirk-playful", { ...smirk("Left", "Right", "eyeWide"), spares: ["mouthSmileRight", "jawOpen"] }),
    face("smirk-smug", { ...smirk("Right", "Left", "eyeSquint"), turns: { "head.flexion": -4 }, spares: ["mouthSmileLeft"] }),
    face("smirk-wry", { ...smirk("Left", "Right", "eyeSquint"), spares: ["mouthDimpleRight"] }),
    face("sadness-melancholy", {
      intensity: 0.7, times: [0.55, 2, 0.85], turns: { "head.flexion": 6, ...eyes({ down: 13 }) },
      shows: { ...pair({ browInnerUp: 0.75, browDown: 0.25, mouthFrown: 0.65, mouthLowerDown: 0.15, eyeDroop: 0.3 }), chinDimple: 0.45 },
    }),
    face("sadness-dejected", {
      intensity: 0.7, times: [0.65, 2, 1], turns: { "head.flexion": 10, "chest.flexion": 3, ...eyes({ down: 20 }) },
      shows: { ...pair({ browInnerUp: 0.6, mouthFrown: 0.65, eyeDroop: 0.55 }), mouthShrugLower: 0.45 }, blinks: { ...HEAVY, dwell: 0.3 },
    }),
    face("sadness-grief", {
      intensity: 0.85, times: [0.7, 2, 1], turns: { "head.flexion": 10, "chest.flexion": 4, ...eyes({ down: 20 }) },
      shows: { ...pair({ browInnerUp: 0.9, browDown: 0.25, mouthFrown: 0.65, mouthLowerDown: 0.3, eyeSquint: 0.4 }), chinDimple: 0.45, mouthShrugLower: 0.45, jawOpen: 0.1 },
      blinks: HEAVY,
    }),
    face("anger-simmering", {
      intensity: 0.8, times: [0.3, 1.5, 0.5], shows: pair({ browDown: 0.85, eyeSquint: 0.45, mouthPress: 0.65, neckTension: 0.4 }), turns: { "head.flexion": 5 }, spares: ["jawOpen"],
    }),
    face("anger-fierce", {
      intensity: 0.8, times: [0.22, 1.5, 0.5], turns: { "head.flexion": 6 },
      shows: pair({ browDown: 0.85, eyeSquint: 0.45, eyeWide: 0.3, nostrilDilate: 0.55, mouthPress: 0.65, neckTension: 0.5 }),
    }),
    face("anger-snarl", {
      intensity: 0.8, times: [0.18, 1.5, 0.5], turns: { "neck.flexion": 4, "head.flexion": 4 },
      shows: { ...pair({ browDown: 0.85, eyeSquint: 0.45, nostrilDilate: 0.55, mouthUpperUp: 0.65, mouthLowerDown: 0.5, neckTension: 0.6 }), jawOpen: 0.25 },
    }),
    // The chin sinks and the eyes stay on whom they are on.
    face("glare", {
      intensity: 0.75, times: [0.25, 2.5, 0.4], shows: pair({ browDown: 0.65, eyeSquint: 0.5, mouthPress: 0.35 }), turns: { "head.flexion": 10 }, looks: true, spares: ["eyeBlinkLeft"],
    }),
    face("fear-uneasy", { intensity: 0.8, times: [0.2, 1.5, 0.6], shows: { ...pair({ eyeWide: 0.4, mouthStretch: 0.35 }), browInnerUp: 0.5 } }),
    // The head is drawn back level on its neck.
    face("fear-frightened", {
      intensity: 0.8, times: [0.15, 1.5, 0.6], turns: { "neck.flexion": -4, "head.flexion": 4, "chest.flexion": -3 },
      shows: { ...pair({ browOuterUp: 0.55, browDown: 0.35, eyeWide: 0.85, eyeSquint: 0.25, mouthStretch: 0.75, neckTension: 0.5 }), browInnerUp: 0.85, jawOpen: 0.4 },
    }),
    face("fear-terror", {
      intensity: 0.8, times: [0.12, 1.5, 0.6], turns: { "neck.flexion": -6, "head.flexion": 6, "chest.flexion": -5 },
      shows: { ...pair({ browOuterUp: 0.7, browDown: 0.35, eyeWide: 1, eyeSquint: 0.25, mouthStretch: 0.9, neckTension: 0.7 }), browInnerUp: 1, jawOpen: 0.55 },
    }),
    face("surprise-mild", { intensity: 0.8, times: [0.15, 0.45, 0.35], shows: { ...pair({ browOuterUp: 0.55, eyeWide: 0.5 }), browInnerUp: 0.55, jawOpen: 0.25 } }),
    face("surprise-startled", {
      intensity: 0.8, times: [0.12, 0.45, 0.35], shows: { ...ASTONISHED, jawOpen: 0.5 }, turns: { "head.flexion": -4, "chest.flexion": -3 }, spares: ["mouthStretchLeft"],
    }),
    face("surprise-stunned", { intensity: 0.8, times: [0.1, 0.6, 0.35], shows: { ...ASTONISHED, jawOpen: 0.65 }, turns: { "head.flexion": -5, "chest.flexion": -3 } }),
    face("disgust-distaste", { intensity: 0.75, times: [0.25, 1.2, 0.4], shows: pair({ noseSneer: 0.5, mouthUpperUp: 0.35 }) }),
    // It turns away to the right.
    face("disgust", {
      intensity: 0.75, times: [0.2, 1.2, 0.4], turns: { "head.flexion": -3, "head.twist": -12 },
      shows: pair({ noseSneer: 0.85, mouthUpperUp: 0.65, nasolabialDeepen: 0.6, eyeSquint: 0.5, browDown: 0.4, mouthFrown: 0.35 }),
    }),
    face("disgust-revulsion", {
      intensity: 0.75, times: [0.18, 1.2, 0.4], turns: { "neck.flexion": -5, "head.flexion": 1 },
      shows: { ...pair({ noseSneer: 0.9, mouthUpperUp: 0.75, nasolabialDeepen: 0.7, eyeSquint: 0.6, browDown: 0.5, mouthFrown: 0.4 }), tongueOut: 0.2, jawOpen: 0.1 },
    }),
    face("contempt", {
      intensity: 0.7, times: [0.25, 1.4, 0.4], shows: { mouthDimpleLeft: 0.7, mouthSmileLeft: 0.35, noseSneerLeft: 0.25, ...pair({ eyeDroop: 0.3 }) }, turns: { "head.flexion": -5 },
      spares: ["mouthDimpleRight"],
    }),
    // The left brow is drawn down, and the head lies over to the right.
    face("confusion", {
      intensity: 0.7, times: [0.3, 1.5, 0.4], turns: { "head.abduction": 10 },
      shows: { browDownLeft: 0.55, browOuterUpRight: 0.25, browInnerUpRight: 0.4, ...pair({ eyeSquint: 0.35 }), jawOpen: 0.12, mouthPucker: 0.15 },
    }),
    face("concentration-calm", { intensity: 1, times: [0.3, 3, 0.4], shows: pair({ browDown: 0.4, eyeSquint: 0.3, mouthPress: 0.25 }) }),
    face("concentration-intense", { intensity: 1, times: [0.3, 3, 0.4], shows: pair({ browDown: 0.55, eyeSquint: 0.4, mouthPress: 0.35 }), looks: true }),
    // The tongue is out at a corner of the mouth.
    face("concentration-strained", {
      intensity: 1, times: [0.3, 3, 0.4], shows: { ...pair({ browDown: 0.55, eyeSquint: 0.45, mouthPress: 0.3 }), tongueOut: 0.1, tongueTipLeft: 0.3 },
    }),
    // The left brow is up and the right one down, and the eyes go to the left.
    face("skepticism", {
      intensity: 0.75, times: [0.35, 1.6, 0.4], turns: { "neck.flexion": -3, "head.flexion": 6, ...eyes({ left: 8 }) }, spares: ["browOuterUpRight"],
      shows: { browOuterUpLeft: 0.8, browInnerUpLeft: 0.35, mouthDimpleLeft: 0.3, browDownRight: 0.45, eyeSquintRight: 0.4, ...pair({ mouthPress: 0.35 }), chinDimple: 0.25 },
    }),
    face("awe", {
      intensity: 0.7, times: [0.8, 2.5, 0.8], shows: { ...pair({ browOuterUp: 0.35, eyeWide: 0.45, mouthSmile: 0.15 }), browInnerUp: 0.45, jawOpen: 0.25 },
      turns: { "head.flexion": -8, "chest.flexion": -3 }, looks: true,
    }),
    // It turns away from the pain, to the left.
    face("pain-wince-sharp", {
      intensity: 0.85, times: [0.12, 0.6, 0.35], turns: { "head.flexion": 4, "head.abduction": -3, "head.twist": 10, "chest.flexion": -3 },
      shows: {
        ...pair({ eyeBlink: 0.9, eyeSquint: 0.9, cheekSquint: 0.85, browDown: 0.8, noseSneer: 0.65, mouthUpperUp: 0.55, mouthStretch: 0.65, neckTension: 0.7 }), jawOpen: 0.3,
      },
    }),
    face("pain-wince-ache", {
      intensity: 0.85, times: [0.3, 2, 0.5], shows: { ...pair({ eyeBlink: 0.5, eyeSquint: 0.7, browDown: 0.5, mouthFrown: 0.45 }), browInnerUp: 0.5, jawOpen: 0.2 },
      turns: { "head.flexion": 5, "chest.flexion": 4 },
    }),
    face("pain-wince-grit", {
      intensity: 0.85, times: [0.15, 1.2, 0.4], shows: pair({ eyeSquint: 0.8, browDown: 0.8, mouthPress: 0.7, mouthStretch: 0.5, neckTension: 0.7 }),
      turns: { "head.flexion": 3, "chest.flexion": -3 }, spares: ["jawOpen"],
    }),
    // The head sinks by 7 degrees twice while the lids are heavy.
    standingCase("facial-exhaustion", 6, () => [
      ...wear({ ...EXHAUSTED, turns: { "chest.flexion": 4 } }),
      playRows("nods", BEGIN, [
        [0, { "head.flexion": 0 }], [0.8, { "head.flexion": 6 }],
        ...[13, 6, 13, 6].map((degrees): playRows.IRow => [(3 + blinking(HEAVY)) / 4, { "head.flexion": degrees }]),
        [0.8, { "head.flexion": 0 }],
      ]),
    ]),
    // The same face while the trunk still heaves after an effort.
    standingCase("facial-exhaustion-breathing", 6, () => [
      ...wear({ ...EXHAUSTED, turns: { "head.flexion": 6, "chest.flexion": 4 } }),
      AutoMovieMotionPosture.layOver({
        id: "heaves", location: here(), from: STAGE_START, lasts: null, ramp: 0.5, law: { type: "wave", period: 4, sines: [{ amplitude: 2, phase: 0 }] },
        on: [{ type: "coordinate", coordinate: { body: "a", of: "spine", axis: "flexion" }, factor: 1 }],
      }),
    ]),
    // A breath fills the lifted chest. The lids close as it runs out, and a smile opens with them.
    standingCase("facial-relief", 4.6, () => relieved()),
    // The palm comes to the breastbone with the smile.
    touchCase("facial-relief-hand", { touches: [{ arrives: 2.05, lasts: 1.2, ends: [["rightPalm", "sternum"]], fingers: { right: FINGERS.eased } }], back: 0.6, also: relieved() }),
    // The eyes go down and to the right, and the smile that follows is held back by the lips.
    face("embarrassment", { ...EMBARRASSED, turns: { ...EMBARRASSED.turns, "head.abduction": 3, "head.twist": -12 } }),
    // The palm rubs the back of the neck by half its breadth to the other side and back.
    handCase("facial-embarrassment-nape", {
      strokes: swung(onNape(0), onNape(-0.04), { arrives: 0.9, count: 2, cycle: 0.6 }), also: wear(EMBARRASSED),
    }),
    face("boredom", { ...BORED, turns: { "chest.flexion": 3, ...eyes({ left: 9 }) } }),
    // The cheeks fill after the blink and let the air burst out, and the chest fills with them.
    standingCase("facial-boredom-puff", 7.2, () => [
      ...wear({ ...BORED, times: [0.8, 3 + blinking(BORED.blinks) + 1.35, 0.8], turns: eyes({ left: -9 }), blinks: undefined }),
      ...lids(BORED.blinks, 0.8 + 1.5),
      playRows("puffs", BEGIN + 0.8 + 1.5 + blinking(BORED.blinks), [
        [0, { ...PUFFED, cheekPuff: 0, mouthClose: 0, ...pair({ mouthPress: 0 }), jawOpen: 0 }], [0.5, PUFFED], [0.3, PUFFED],
        [0.15, { cheekPuff: 0.1, mouthClose: 0, ...pair({ mouthPress: 0.1 }), jawOpen: 0.1 }], [0.4, { cheekPuff: 0, ...pair({ mouthPress: 0 }), jawOpen: 0 }],
      ]),
      playRows("slouches", BEGIN, [
        [0, { "chest.flexion": 0 }], [0.8, { "chest.flexion": 3 }], [1.5 + blinking(BORED.blinks), { "chest.flexion": 3 }], [0.5, { "chest.flexion": -1 }],
        [0.3, { "chest.flexion": -1 }], [0.55, { "chest.flexion": 3 }], [1.5, { "chest.flexion": 3 }], [0.8, { "chest.flexion": 0 }],
      ]),
    ]),
    // The chin trembles with uneven strokes, the lids blink, and a swallow catches in the throat.
    standingCase("facial-tearful-tremble", 4.9, () => [
      ...wear({ intensity: 0.8, times: [0.6, TREMBLES + blinking(WET) + 4 * 0.12, 0.6], shows: { ...pair({ eyeSquint: 0.45 }), browInnerUp: 0.8 }, turns: eyes({ down: -5.6 }) }),
      playRows("quivers", BEGIN, [
        [0, quiver(0)], ...TREMORS.map(([, share], index): playRows.IRow => [index === 0 ? 0.6 : TREMORS[index - 1]![0], quiver(share)]), [TREMORS.at(-1)![0], quiver(0)],
      ]),
      ...lids(WET, 0.6 + TREMBLES),
      playRows("gulps", BEGIN + 0.6 + TREMBLES + blinking(WET), gulpRows(0.12, 0.8)),
    ]),
    // The eyes go to the left, over the top and to the right. The head lies over to the left until then.
    standingCase("facial-eye-roll", 1.6, () => [
      playRows("rolls", BEGIN, [
        [0, { ...eyes({ left: 0, down: 0 }), ...pair({ browOuterUp: 0, mouthPress: 0 }), "head.abduction": 0 }],
        [0.18, { ...eyes({ left: 35, down: 0 }), ...pair({ browOuterUp: 0, mouthPress: 0 }) }],
        [0.18, { ...eyes({ left: 0, down: -25 }), ...pair({ browOuterUp: 0.35, mouthPress: 0.3 }), "head.abduction": -6 }],
        [0.18, { ...eyes({ left: -35, down: 0 }), ...pair({ browOuterUp: 0, mouthPress: 0 }) }],
        [0.18, { ...eyes({ left: 0, down: 0 }), "head.abduction": 0 }],
      ]),
    ]),
    face("squint", { intensity: 1, times: [0.25, 1, 0.3], shows: pair({ eyeSquint: 0.75, cheekSquint: 0.35, browDown: 0.4 }), turns: { "neck.flexion": 3, "head.flexion": -1 } }),
    face("pout", { intensity: 1, times: [0.3, 1.2, 0.3], shows: { mouthPucker: 0.55, mouthShrugLower: 0.5, browInnerUp: 0.3 }, turns: { "head.flexion": 6 } }),
    face("tongue-out", { intensity: 1, times: [0.25, 0.8, 0.25], shows: { tongueOut: 0.7, jawOpen: 0.25, ...pair({ mouthSmile: 0.3, eyeSquint: 0.2 }) }, turns: { "head.flexion": 3 } }),
    face("wide-eyed", { intensity: 1, times: [0.1, 0.8, 0.3], shows: { ...pair({ eyeWide: 0.85, browOuterUp: 0.55 }), browInnerUp: 0.55 } }),
    face("nostril-flare", { intensity: 1, times: [0.15, 0.6, 0.3], shows: pair({ nostrilDilate: 0.85, mouthPress: 0.4, neckTension: 0.45 }), turns: { "chest.flexion": -4 } }),
    // The eyes dart to the left during the swallow.
    standingCase("facial-gulp", 1.6, () => [
      playRows("gulps", BEGIN, gulpRows(0.2, 1)),
      playRows("darts", BEGIN, [[0, eyes({ left: 0 })], [0.2, eyes({ left: 22 })], [0.4, eyes({ left: 22 })], [0.2, eyes({ left: 0 })]]),
    ]),
  ];
}

/** A tense breath in, a breath out behind closed lids, and a smile. */
function relieved(): readonly IAutoMovieStagingGroup[] {
  return [
    playRows("tension", BEGIN, [[0, NONE_TENSE], [0.6, TENSE], [0.25, NONE_TENSE]]),
    playRows("breath", BEGIN, [[0, { "chest.flexion": 0 }], [0.6, { "chest.flexion": -4 }], [1.1, { "chest.flexion": 0 }]]),
    ...wear({ intensity: 0.75, times: [0.25, 0.85, 0.35], shows: { ...pair({ eyeBlink: 0.9 }), jawOpen: 0.15, mouthFunnel: 0.25 } }, 0.6, "release"),
    ...wear({ intensity: 0.75, times: [0.35, 1.2, 0.6], shows: pair({ mouthSmile: 0.35, cheekSquint: 0.25 }) }, 1.7, "smile"),
  ];
}

/** The left palm on the back of the neck, some metres to the left of its middle. The skin falls away to the sides. */
function onNape(across: number): Omit<handCase.IStroke, "arrives" | "lasts"> {
  const place = shifted(onPart("a", "nape"), { x: across, y: -Math.abs(across) / 5 });
  return { hands: { left: { fingers: FINGERS.eased } }, meets: [["leftPalm", facing(place), tilted(45)]] };
}

/** A face that comes, stays and goes. */
interface IFace {
  /** Share of the weights that shows. */
  readonly intensity: number;

  /** Seconds in which it comes, for which it stays besides its blinks, and in which it goes. */
  readonly times: readonly [rise: number, hold: number, leave: number];

  /** The weights at full intensity. */
  readonly shows: playRows.IShown;

  /** Degrees of joints that go with it. */
  readonly turns?: playRows.IShown;

  /** What comes some seconds after the rest and goes some seconds after it. */
  readonly follow?: { readonly lag: number; readonly linger: number; readonly shows: playRows.IShown };

  /** Blinks in the middle of its stay, which they lengthen. */
  readonly blinks?: IBlinks | undefined;

  /** The eyes are on a place ahead all the while. */
  readonly looks?: boolean;

  /** Channels that stay at rest. */
  readonly spares?: readonly string[];
}

interface IBlinks {
  readonly count: number;

  /** Seconds of open eyes between two. */
  readonly gap: number;

  /** Seconds in which they close, are shut and open. */
  readonly close: number;
  readonly dwell: number;
  readonly open: number;
}

/** A person who stands wears one face, and the promises for its channels at rest. */
function face(name: string, worn: IFace): IStagedCase {
  const { times: [rise, hold, leave], follow, blinks, spares = [] } = worn;
  const seconds: number = BEGIN + rise + (follow?.lag ?? 0) + hold + blinking(blinks) + leave + (follow?.linger ?? 0) + 0.3;
  return standingCase(`facial-${name}`, seconds, () => [
    ...wear(worn),
    ...spares.map((channel) =>
      promised(`${channel} stays at rest`, here(), at("face/key1"), { type: "coordinate", coordinate: { body: "a", of: channel } }, { most: 0 }, 0.01)),
  ]);
}

/** The acts of a face: itself, what follows it, its blinks and its look. */
function wear({ intensity, times: [rise, hold, leave], shows, turns = {}, follow, blinks, looks = false }: IFace, start: number = 0, id: string = "face"): readonly IAutoMovieStagingGroup[] {
  const { lag, linger } = follow ?? { lag: 0, linger: 0 };
  const stay: number = hold + blinking(blinks);
  const envelope = (name: string, begin: number, shown: playRows.IShown, stays: number, goes: number): IAutoMovieStagingGroup => {
    const none: playRows.IShown = Object.fromEntries(Object.keys(shown).map((key) => [key, 0]));
    return playRows(name, BEGIN + begin, [[0, none], [rise, shown], [stays, shown], [goes, none]]);
  };
  const sized = (weights: playRows.IShown): playRows.IShown => Object.fromEntries(Object.entries(weights).map(([key, weight]) => [key, intensity * weight]));
  return [
    envelope(id, start, { ...sized(shows), ...turns }, lag + stay, leave),
    ...(follow === undefined ? [] : [envelope(`${id}Trail`, start + lag, sized(follow.shows), stay, leave + linger)]),
    ...lids(blinks, start + rise + lag + hold / 2),
    ...(looks ? eyesOn({ person: "a", id: `${id}Eyes`, location: here(), from: at(STAGE_START.id, BEGIN + start), toward: worldAt({ x: 0, y: 1.6, z: 2 }), arrives: rise, lasts: at(`${id}/key2`) }) : []),
  ];
}

/** The act `blinks`: both lids close and open some times. */
function lids(blinks: IBlinks | undefined, start: number): readonly IAutoMovieStagingGroup[] {
  if (blinks === undefined) return [];
  const { count, gap, close, dwell, open } = blinks;
  const [shut, wide] = [pair({ eyeBlink: 1 }), pair({ eyeBlink: 0 })];
  return [playRows("blinks", BEGIN + start, [
    [0, wide],
    ...Array.from({ length: count }, (_, index): readonly playRows.IRow[] => [
      ...(index === 0 ? [] : [[gap, wide] as const]), [close, shut], [dwell, shut], [open, wide],
    ]).flat(),
  ])];
}

/** Seconds of all blinks. */
function blinking(blinks: IBlinks | undefined): number {
  if (blinks === undefined) return 0;
  const { count, gap, close, dwell, open } = blinks;
  return count * (close + dwell + open) + (count - 1) * gap;
}

/** Degrees by which both eyes are turned together. Absent, that axis is left open. */
function eyes({ down, left }: { readonly down?: number; readonly left?: number }): playRows.IShown {
  return Object.fromEntries(["leftEye", "rightEye"].flatMap((eye) => [
    ...(down === undefined ? [] : [[`${eye}.flexion`, down]]), ...(left === undefined ? [] : [[`${eye}.twist`, left]]),
  ]));
}

/** A one-sided smile with closed lips. */
function smirk(leading: "Left" | "Right", other: "Left" | "Right", eye: "eyeWide" | "eyeSquint"): IFace {
  return {
    intensity: 0.7, times: [0.2, 1.2, 0.35],
    shows: { [`mouthSmile${leading}`]: 0.65, [`mouthDimple${leading}`]: 0.45, [`cheekSquint${leading}`]: 0.25, [`${eye}${other}`]: 0.15, mouthClose: 0.5 },
  };
}

/** The trembling chin at a share of its greatest size. */
function quiver(share: number): playRows.IShown {
  return { chinDimple: 0.32 * share, mouthShrugLower: 0.28 * share, ...pair({ mouthLowerDown: 0.2 * share }) };
}

/** Seconds of standing before a face. */
const BEGIN: number = 0.3;

/** A smile that reaches the eyes. */
const GENUINE: IFace = {
  intensity: 0.75, times: [0.3, 1.5, 0.65], shows: { ...pair({ mouthSmile: 0.75, mouthDimple: 0.2 }), jawOpen: 0.12 },
  follow: { lag: 0.04, linger: 0.1, shows: pair({ cheekSquint: 0.65, eyeSquint: 0.45 }) },
};

const ASTONISHED: playRows.IShown = { ...pair({ browOuterUp: 0.85, eyeWide: 0.85 }), browInnerUp: 0.85 };

/** A slow blink of heavy lids. */
const HEAVY: IBlinks = { count: 1, gap: 0, close: 0.18, dwell: 0.35, open: 0.26 };

/** The eyes go down and to the right, and a pressed smile follows. */
const EMBARRASSED: IFace = {
  intensity: 0.7, times: [0.5, 1.8, 0.5], shows: {}, turns: { "head.flexion": 10, ...eyes({ down: 20, left: -15 }) },
  follow: { lag: 0.2, linger: 0.2, shows: { mouthSmileRight: 0.45, mouthSmileLeft: 0.4, ...pair({ mouthPress: 0.5 }) } },
  blinks: { count: 2, gap: 0.22, close: 0.075, dwell: 0.02, open: 0.155 },
};

/** Quick blinks that hold back tears. */
const WET: IBlinks = { count: 3, gap: 0.1, close: 0.06, dwell: 0.02, open: 0.12 };

const EXHAUSTED: IFace = { intensity: 0.75, times: [0.8, 3, 0.8], shows: { ...pair({ eyeDroop: 0.6, mouthFrown: 0.2 }), jawOpen: 0.12 }, blinks: HEAVY };

const BORED = {
  intensity: 0.7, times: [0.8, 3, 0.8], shows: { ...pair({ eyeDroop: 0.55, mouthFrown: 0.15 }), mouthShrugLower: 0.2 }, blinks: { ...HEAVY, dwell: 0.25 },
} as const satisfies IFace;

/** The face on the breath in, and the same channels at rest. */
const TENSE: playRows.IShown = { browInnerUp: 0.3, ...pair({ mouthPress: 0.26 }) };
const NONE_TENSE: playRows.IShown = { browInnerUp: 0, ...pair({ mouthPress: 0 }) };

/** Cheeks full of air. */
const PUFFED: playRows.IShown = { cheekPuff: 0.6, mouthClose: 0.21, ...pair({ mouthPress: 0.28 }) };

/** Seconds to the next stroke of the trembling chin, and the size of each. Uneven ones tremble, even ones beat. */
const TREMORS: readonly (readonly [seconds: number, share: number])[] = [
  [0.07, 0.75], [0.06, 0.35], [0.08, 0.9], [0.07, 0.5], [0.06, 0.8], [0.09, 0.3], [0.07, 1], [0.06, 0.55], [0.08, 0.85], [0.1, 0.4],
  [0.24, 0.5], [0.07, 0.95], [0.06, 0.45], [0.08, 1], [0.07, 0.6], [0.09, 0.9], [0.07, 0.4], [0.08, 0.7], [0.12, 0.3],
];

/** Seconds of all strokes. */
const TREMBLES: number = TREMORS.reduce((sum, [seconds]) => sum + seconds, 0);
