import type { IAutoMovieStagingGroup } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { EXPRESSIONS } from "../../../internal/expression/EXPRESSIONS";
import type { IShown } from "../../../internal/expression/IShown";
import { eyesTurned } from "../../../internal/expression/eyesTurned";
import { expressionHelpers } from "../../../internal/expression/expressionHelpers";
import { AutoMovieMotionExpression } from "../../../templates/expression/expressive/AutoMovieMotionExpression";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { chestLifted } from "./chestLifted";
import type { IStagedCase } from "./IStagedCase";
import { gulpRows } from "./gulpRows";
import { handCase } from "./handCase";
import { pair } from "../../../internal/expression/pair";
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
 */
export function facialCases(): readonly IStagedCase[] {
  return [
    face("joy-genuine"),
    face("joy-polite", { spares: ["eyeSquintLeft"] }),
    face("joy-grin"),
    face("joy-warm", { spares: ["jawOpen"] }),
    // Two faces without a name.
    face("show", { spares: ["jawOpen"] }),
    face("show-sided", { spares: ["mouthDimpleLeft"] }),
    face("smirk-playful", { spares: ["mouthSmileRight", "jawOpen"] }),
    face("smirk-smug", { spares: ["mouthSmileLeft"] }),
    face("smirk-wry", { spares: ["mouthDimpleRight"] }),
    face("sadness-melancholy"),
    face("sadness-dejected"),
    face("sadness-grief"),
    face("anger-simmering", { spares: ["jawOpen"] }),
    face("anger-fierce"),
    face("anger-snarl"),
    // The chin sinks and the eyes stay on whom they are on.
    face("glare", { looks: true, spares: ["eyeBlinkLeft"] }),
    face("fear-uneasy"),
    // The head is drawn back level on its neck.
    face("fear-frightened"),
    face("fear-terror"),
    face("surprise-mild"),
    face("surprise-startled", { spares: ["mouthStretchLeft"] }),
    face("surprise-stunned"),
    face("disgust-distaste"),
    // It turns away to the right.
    face("disgust"),
    face("disgust-revulsion"),
    face("contempt", { spares: ["mouthDimpleRight"] }),
    // The left brow is drawn down, and the head lies over to the right.
    face("confusion"),
    face("concentration-calm"),
    face("concentration-intense", { looks: true }),
    // The tongue is out at a corner of the mouth.
    face("concentration-strained"),
    // The left brow is up and the right one down, and the eyes go to the left.
    face("skepticism", { spares: ["browOuterUpRight"] }),
    face("awe", { looks: true }),
    // It turns away from the pain, to the left.
    face("pain-wince-sharp"),
    face("pain-wince-ache"),
    face("pain-wince-grit", { spares: ["jawOpen"] }),
    // The head sinks by 7 degrees twice while the lids are heavy.
    standingCase("facial-exhaustion", 6, () => [
      wear("exhaustion"),
      playRows("nods", BEGIN, [
        [0, { "head.flexion": 0 }], [0.8, { "head.flexion": 6 }],
        ...[13, 6, 13, 6].map((degrees): playRows.IRow => [(3 + blinking(EXHAUSTED.blinks)) / 4, { "head.flexion": degrees }]),
        [0.8, { "head.flexion": 0 }],
      ]),
    ]),
    // The same face while the trunk still heaves after an effort.
    standingCase("facial-exhaustion-breathing", 6, () => [
      wear({ ...EXHAUSTED, turns: { "head.flexion": 6, "chest.flexion": 4 } }),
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
    face("embarrassment"),
    // The palm rubs the back of the neck by half its breadth to the other side and back.
    handCase("facial-embarrassment-nape", {
      strokes: swung(onNape(0), onNape(-0.04), { arrives: 0.9, count: 2, cycle: 0.6 }), also: [wear({ ...EXPRESSIONS.embarrassment, turns: { "head.flexion": 10, ...eyesTurned({ down: 20, left: -15 }) } })],
    }),
    face("boredom"),
    // The cheeks fill after the blink and let the air burst out, and the chest fills with them.
    standingCase("facial-boredom-puff", 7.2, () => [
      wear({ ...BORED, times: [0.8, 3 + blinking(BORED.blinks) + 1.35, 0.8], turns: eyesTurned({ left: -9 }), blinks: undefined }),
      lids(BORED.blinks, 0.8 + 1.5),
      playRows("puffs", BEGIN + 0.8 + 1.5 + blinking(BORED.blinks), [
        [0, { ...PUFFED, cheekPuff: 0, mouthClose: 0, ...pair({ mouthPress: 0 }), jawOpen: 0 }], [0.5, PUFFED], [0.3, PUFFED],
        [0.15, { cheekPuff: 0.1, mouthClose: 0, ...pair({ mouthPress: 0.1 }), jawOpen: 0.1 }], [0.4, { cheekPuff: 0, ...pair({ mouthPress: 0 }), jawOpen: 0 }],
      ]),
      playRows("slouches", BEGIN, [
        [0, chestLifted(0, 0)], [0.8, chestLifted(3, 0)], [1.5 + blinking(BORED.blinks), chestLifted(3, 0)], [0.5, chestLifted(-1, 6)],
        [0.3, chestLifted(-1, 6)], [0.55, chestLifted(3, 0)], [1.5, chestLifted(3, 0)], [0.8, chestLifted(0, 0)],
      ]),
    ]),
    // The chin trembles with uneven strokes, the lids blink, and a swallow catches in the throat.
    standingCase("facial-tearful-tremble", 4.9, () => [
      wear({ intensity: 0.8, times: [0.6, TREMBLES + blinking(WET) + 4 * 0.12, 0.6], shows: { ...pair({ eyeSquint: 0.45 }), browInnerUp: 0.8 }, turns: eyesTurned({ down: -5.6 }) }),
      playRows("quivers", BEGIN, [
        [0, quiver(0)], ...TREMORS.map(([, share], index): playRows.IRow => [index === 0 ? 0.6 : TREMORS[index - 1]![0], quiver(share)]), [TREMORS.at(-1)![0], quiver(0)],
      ]),
      lids(WET, 0.6 + TREMBLES),
      playRows("gulps", BEGIN + 0.6 + TREMBLES + blinking(WET), gulpRows(0.12, 0.8)),
    ]),
    // The eyes go to the left, over the top and to the right. The head lies over to the left until then.
    standingCase("facial-eye-roll", 1.6, () => [
      playRows("rolls", BEGIN, [
        [0, { ...eyesTurned({ left: 0, down: 0 }), ...pair({ browOuterUp: 0, mouthPress: 0 }), "head.abduction": 0 }],
        [0.18, { ...eyesTurned({ left: 35, down: 0 }), ...pair({ browOuterUp: 0, mouthPress: 0 }) }],
        [0.18, { ...eyesTurned({ left: 0, down: -25 }), ...pair({ browOuterUp: 0.35, mouthPress: 0.3 }), "head.abduction": -6 }],
        [0.18, { ...eyesTurned({ left: -35, down: 0 }), ...pair({ browOuterUp: 0, mouthPress: 0 }) }],
        [0.18, { ...eyesTurned({ left: 0, down: 0 }), "head.abduction": 0 }],
      ]),
    ]),
    face("squint"),
    face("pout"),
    face("tongue-out"),
    face("wide-eyed"),
    face("nostril-flare"),
    // The eyes dart to the left during the swallow.
    standingCase("facial-gulp", 1.6, () => [
      playRows("gulps", BEGIN, gulpRows(0.2, 1)),
      playRows("darts", BEGIN, [[0, eyesTurned({ left: 0 })], [0.2, eyesTurned({ left: 22 })], [0.4, eyesTurned({ left: 22 })], [0.2, eyesTurned({ left: 0 })]]),
    ]),
  ];
}

/** A tense breath in, a breath out behind closed lids, and a smile. */
function relieved(): readonly IAutoMovieStagingGroup[] {
  return [
    playRows("tension", BEGIN, [[0, NONE_TENSE], [0.6, TENSE], [0.25, NONE_TENSE]]),
    playRows("breath", BEGIN, [[0, breath(0)], [0.6, breath(1)], [1.1, breath(0)]]),
    wear({ intensity: 0.75, times: [0.25, 0.85, 0.35], shows: { ...pair({ eyeBlink: 0.9 }), jawOpen: 0.15, mouthFunnel: 0.25 } }, 0.6, "release"),
    wear({ intensity: 0.75, times: [0.35, 1.2, 0.6], shows: pair({ mouthSmile: 0.35, cheekSquint: 0.25 }) }, 1.7, "smile"),
  ];
}

/** A chest that is lifted by a share of a deep breath, and the shoulders with it. */
function breath(share: number): IShown {
  return chestLifted(-4 * share, 8 * share);
}

/** The left palm on the back of the neck, some metres to the left of its middle. The skin falls away to the sides. */
function onNape(across: number): Omit<handCase.IStroke, "arrives" | "lasts"> {
  const place = shifted(onPart("a", "nape"), { x: across, y: -Math.abs(across) / 5 });
  return { hands: { left: { fingers: FINGERS.eased } }, meets: [["leftPalm", facing(place), tilted(45)]] };
}

/** A person who stands wears one face, with the promises for its channels at rest. The eyes are on a place ahead all the while where it looks. */
function face(name: Named, { spares = [], looks = false }: { readonly spares?: readonly string[]; readonly looks?: boolean } = {}): IStagedCase {
  return standingCase(`facial-${name}`, BEGIN + faceLasts(EXPRESSIONS[name]) + 0.3, () => [
    wear(name, 0, "face", looks),
    ...spares.map((channel) =>
      promised(`${channel} stays at rest`, here(), at("face/shown"), { type: "coordinate", coordinate: { body: "a", of: channel } }, { most: 0 }, 0.01)),
  ]);
}

/** A face as an act that begins so many seconds after the person has stood. */
function wear(worn: Named | AutoMovieMotionExpression.IExpression, start: number = 0, id: string = "face", looks: boolean = false): IAutoMovieStagingGroup {
  const row: AutoMovieMotionExpression.IExpression = typeof worn === "string" ? expressionHelpers.named(worn) : worn;
  const [rises, hold, falls] = row.times;
  const lag: number = row.follow?.lag ?? 0;
  return AutoMovieMotionExpression.show({
    id, location: here(), from: at(STAGE_START.id, BEGIN + start), body: "a", face: row,
    intensity: row.intensity, rises, holds: lag + hold + blinking(row.blinks), falls,
    ...(row.blinks === undefined ? {} : { blinks: { at: lag + hold / 2, blinks: row.blinks } }),
    ...(looks ? { toward: worldAt({ x: 0, y: 1.6, z: 2 }) } : {}),
  });
}

/** The act `blinks`, so many seconds after the person has stood. */
function lids(blinks: AutoMovieMotionExpression.IBlinks, start: number): IAutoMovieStagingGroup {
  return AutoMovieMotionExpression.blink({ id: "blinks", location: here(), from: at(STAGE_START.id, BEGIN + start), body: "a", blinks });
}

/** Seconds of a face with its own times. */
function faceLasts({ times: [rise, hold, leave], follow, blinks }: AutoMovieMotionExpression.IExpression): number {
  return rise + (follow?.lag ?? 0) + hold + blinking(blinks) + leave + (follow?.linger ?? 0);
}

/** Seconds of all blinks. */
function blinking(blinks: AutoMovieMotionExpression.IBlinks | undefined): number {
  if (blinks === undefined) return 0;
  const { count, gap, close, dwell, open } = blinks;
  return count * (close + dwell + open) + (count - 1) * gap;
}

type Named = keyof typeof EXPRESSIONS;
const { boredom: BORED, exhaustion: EXHAUSTED } = EXPRESSIONS;

/** The trembling chin at a share of its greatest size. */
function quiver(share: number): IShown {
  return { chinDimple: 0.32 * share, mouthShrugLower: 0.28 * share, ...pair({ mouthLowerDown: 0.2 * share }) };
}

/** Seconds of standing before a face. */
const BEGIN: number = 0.3;

/** Quick blinks that hold back tears. */
const WET: AutoMovieMotionExpression.IBlinks = { count: 3, gap: 0.1, close: 0.06, dwell: 0.02, open: 0.12 };

/** The face on the breath in, and the same channels at rest. */
const TENSE: IShown = { browInnerUp: 0.3, ...pair({ mouthPress: 0.26 }) };
const NONE_TENSE: IShown = { browInnerUp: 0, ...pair({ mouthPress: 0 }) };

/** Cheeks full of air. */
const PUFFED: IShown = { cheekPuff: 0.6, mouthClose: 0.21, ...pair({ mouthPress: 0.28 }) };

/** Seconds to the next stroke of the trembling chin, and the size of each. Uneven ones tremble, even ones beat. */
const TREMORS: readonly (readonly [seconds: number, share: number])[] = [
  [0.07, 0.75], [0.06, 0.35], [0.08, 0.9], [0.07, 0.5], [0.06, 0.8], [0.09, 0.3], [0.07, 1], [0.06, 0.55], [0.08, 0.85], [0.1, 0.4],
  [0.24, 0.5], [0.07, 0.95], [0.06, 0.45], [0.08, 1], [0.07, 0.6], [0.09, 0.9], [0.07, 0.4], [0.08, 0.7], [0.12, 0.3],
];

/** Seconds of all strokes. */
const TREMBLES: number = TREMORS.reduce((sum, [seconds]) => sum + seconds, 0);
