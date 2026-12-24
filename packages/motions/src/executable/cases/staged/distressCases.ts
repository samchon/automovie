import { AutoMovieArchetypeTissue } from "@automovie/archetypes";
import type { AutoMovieHumanSide, IAutoMovieFrameOffset, IAutoMovieStagingGroup } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { BREATH_FACES } from "./BREATH_FACES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import { asPerson } from "./asPerson";
import { feltCase } from "./feltCase";
import { handCase } from "./handCase";
import { inHand } from "./inHand";
import { limbs } from "./limbs";
import { pair } from "../../../internal/expression/pair";
import { playRows } from "./playRows";
import { promised } from "./promised";
import { pulsed } from "./pulsed";
import { standingCase } from "./standingCase";
import { still } from "../../../internal/expression/still";
import { tilted } from "../../../internal/whole-body/tilted";
import { touchCase } from "./touchCase";
import { shoulders } from "../../../internal/expression/shoulders";
import { says } from "./says";

/**
 * Laughter, crying, raised voices, the reflexes of breath, and hands on what hurts.
 *
 * A burst of a laugh, a sob or a cough is one way of chest, head and jaw there and back. The
 * face stays as long as the bursts do. All weights, degrees and seconds are chosen.
 */
export function distressCases(): readonly IStagedCase[] {
  return [...laughs(), ...cries(), wipes(), ...voices(), ...sighs(), ...gasps(), ...yawns(), ...coughs(), ...sneezes(), hiccup(), ...states(), ...hurts()];
}

/** One burst: its seconds, those to its peak, and what shows there. */
type IBurst = readonly [seconds: number, rise: number, peak: playRows.IShown];

/** Bursts one after another from a second of the staging on. */
function bursts(id: string, start: number, list: readonly [IBurst, ...IBurst[]]): IAutoMovieStagingGroup {
  const rest: playRows.IShown = still(Object.assign({}, ...list.map(([, , peak]) => peak)) as playRows.IShown);
  return playRows(id, start, [[0, rest], ...list.flatMap(([seconds, rise, peak]): readonly playRows.IRow[] => [[rise, peak], [seconds - rise, rest]])]);
}

function sum(list: readonly IBurst[]): number {
  return list.reduce((total, [seconds]) => total + seconds, 0);
}

/** The shoulders jump with a sob, whether it lifts the chest or folds it. */
function heaved(chest: number): playRows.IShown {
  return { "chest.flexion": chest, ...shoulders({ up: 3 + Math.abs(chest) / 2 }) };
}

/** Each burst is smaller and longer than the one before. */
function laughs(): readonly IStagedCase[] {
  const burst = (seconds: number, rise: number, jawOpen: number, chest: number): IBurst => [seconds, rise, { jawOpen, "chest.flexion": chest, ...shoulders({ up: 1.5 * chest }) }];
  const laugh = (name: string, face: playRows.IShown, recover: number, list: readonly [IBurst, ...IBurst[]], more: Pick<feltCase.IFelt, "touches" | "fingers"> = {}): IStagedCase =>
    feltCase(`distress-laugh-${name}`, { approach: 0.15, lasts: sum(list), recover, wears: face, also: [bursts("laughs", feltCase.BEGIN + 0.15, list)], ...more });
  const giggles = [burst(0.18, 0.08, 0.3, 2), burst(0.18, 0.08, 0.27, 2), burst(0.2, 0.09, 0.24, 2), burst(0.22, 0.1, 0.18, 2)] as const;
  return [
    laugh("chuckle", BREATH_FACES.chuckle, 0.6, [burst(0.28, 0.12, 0.24, 3), burst(0.3, 0.13, 0.2, 2.5), burst(0.34, 0.15, 0.15, 2)]),
    laugh("giggle", BREATH_FACES.chuckle, 0.5, giggles),
    laugh("warm-laugh", BREATH_FACES.warm, 0.7, [burst(0.22, 0.09, 0.55, 5), burst(0.23, 0.1, 0.5, 4.5), burst(0.25, 0.11, 0.42, 3.5), burst(0.28, 0.12, 0.3, 2.5)]),
    laugh("belly-laugh", BREATH_FACES.belly, 0.8, [burst(0.26, 0.11, 0.75, 10), burst(0.27, 0.12, 0.7, 9), burst(0.28, 0.12, 0.6, 8), burst(0.32, 0.14, 0.5, 6)]),
    laugh("nervous-laugh", BREATH_FACES.nervous, 0.3, [burst(0.2, 0.09, 0.27, 3), burst(0.2, 0.09, 0.2, 2.5)]),
    laugh("scoff", BREATH_FACES.scoff, 0.4, [burst(0.34, 0.1, 0.18, 4)]),
    laugh("covered", BREATH_FACES.chuckle, 0.5, giggles, { touches: [["rightPalm", "mouth", 45]], fingers: { right: FINGERS.eased } }),
  ];
}

/** Sobs lift or fold the chest, and hands may cover the face. */
function cries(): readonly IStagedCase[] {
  const sob = (seconds: number, rise: number, chest: number): IBurst => [seconds, rise, heaved(chest)];
  const cry = (name: string, face: playRows.IShown, [approach, recover]: readonly [number, number], list: readonly [IBurst, ...IBurst[]], sides: readonly AutoMovieHumanSide[]): IStagedCase => {
    const [first, ...others] = sides.map((side) => [`${side}Palm`, `${side}Cheek`, 45] as const);
    return feltCase(`distress-cry-${name}`, {
      approach, lasts: sum(list), recover, wears: face, also: [bursts("sobs", feltCase.BEGIN + approach, list)],
      ...(first === undefined ? {} : { touches: [first, ...others] as const, fingers: Object.fromEntries(sides.map((side) => [side, FINGERS.eased])) }),
    });
  };
  return [
    cry("sniffle", BREATH_FACES.sniffle, [0.4, 0.6], [sob(0.6, 0.15, -3)], []),
    cry("quiet", BREATH_FACES.weep, [0.6, 1], WEEPING, ["right"]), cry("cheek", BREATH_FACES.weep, [0.6, 1], WEEPING, ["left"]),
    cry("sob", BREATH_FACES.sob, [0.5, 0.9], [sob(0.45, 0.15, -5), sob(0.3, 0.12, -4), sob(0.8, 0.3, 10)], ["right"]),
    cry("breakdown", BREATH_FACES.sob, [0.8, 1.2], [sob(0.6, 0.2, 18), sob(0.7, 0.25, 20), sob(0.9, 0.3, 16)], SIDES),
  ];
}

/** A tissue in the hand is at the inner corner of the eye before each sob and at the outer one on it. */
function wipes(): IStagedCase {
  const [approach, recover] = [0.6, 1];
  const face = onPart("tissue", "face");
  // The eye looks out along its +Z, and the lid lies a little below its middle.
  const lid = (out: number): IAutoMovieFrameOffset => ({
    type: "offset", from: onPart("a", "rightEye"), by: { position: { x: -out, y: -0.008, z: 0.016 }, rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 } },
  });
  const wiped = (out: number, arrives: number): AutoMovieMotionReach.IThrough.IPlace => ({ end: face, target: facing(lid(out)), hold: tilted(40), arrives, stance: UNSTATED });
  const palm = onPart("a", "rightPalm");
  return standingCase("distress-cry-wipe", feltCase.BEGIN + approach + sum(WEEPING) + recover + 0.3, () => [
    // The sheet is pinched in its middle under the pads of the bent fingers.
    inHand.holds("tissue", { a: onPart("tissue", "grip"), b: onPart("a", "rightMiddlePad") }),
    AutoMovieMotionReach.through({
      id: "wipes", location: here(), from: at(STAGE_START.id, feltCase.BEGIN),
      targets: [
        wiped(-CORNER, approach),
        ...WEEPING.flatMap(([seconds, rise]) => [wiped(CORNER, rise), wiped(-CORNER, seconds - rise)]),
        { end: palm, target: held(palm, STAGE_START), arrives: recover, stance: UNSTATED },
      ],
    }),
    playRows("wears", feltCase.BEGIN, [[0, still(BREATH_FACES.weep)], [approach, BREATH_FACES.weep], [sum(WEEPING), BREATH_FACES.weep], [recover, still(BREATH_FACES.weep)]]),
    bursts("sobs", feltCase.BEGIN + approach, WEEPING),
  ], undefined, () => [inHand.placed(placeModel({
    declaration: AutoMovieArchetypeTissue.create({ location: here(), id: "tissue", length: 0.2, width: 0.2, thickness: 0.0004, mass: 0.0016 }), at: { x: 0, y: 0, z: 0 },
  }))]);
}

/** The mouth opens for a shout, a scream, a call or a note, and the head goes back. */
function voices(): readonly IStagedCase[] {
  const voice = (name: string, face: playRows.IShown, [approach, lasts, recover]: readonly [number, number, number], [head, chest]: readonly [number, number], { words, cupped = false }: { readonly words?: number; readonly cupped?: boolean } = {}): IStagedCase =>
    feltCase(`distress-vocalize-${name}`, {
      approach, lasts, recover, wears: { ...face, "head.flexion": head, "chest.flexion": chest, ...shoulders({ up: -head }) },
      ...(words === undefined ? {} : { also: [says("says", "a", at(STAGE_START.id, feltCase.BEGIN + approach), lasts, words)] }),
      ...(cupped ? { touches: [["leftPalm", "leftCheek", 50], ["rightPalm", "rightCheek", 50]] as const, fingers: { left: FINGERS.cupped, right: FINGERS.cupped } } : {}),
    });
  return [
    // Words over a mouth that is open already show less of each sound. A scream has none.
    voice("shout", BREATH_FACES.shout, [0.35, 0.9, 0.6], [-6, -4], { words: 0.5 }), voice("scream", BREATH_FACES.scream, [0.25, 1.2, 0.8], [-10, -6]),
    voice("call-out", BREATH_FACES.shout, [0.4, 1, 0.6], [-4, -4], { words: 0.5 }), voice("sing", BREATH_FACES.sing, [0.5, 2, 0.8], [-5, -5], { words: 0.5 }),
    voice("cupped", BREATH_FACES.shout, [0.4, 1, 0.6], [-4, -4], { words: 0.5, cupped: true }),
  ];
}

/** A deep breath in with a closed mouth, a short stop, and a long breath out in which the trunk sinks. */
function sighs(): readonly IStagedCase[] {
  const sigh = (mood: string, [inhale, exhale, recover]: readonly [number, number, number], [lift, slump]: readonly [number, number], face: playRows.IShown): IStagedCase => {
    const [none, filled] = [{ ...still(face), "chest.flexion": 0, "head.flexion": 0, ...shoulders({}) }, { ...still(face), "chest.flexion": -lift, "head.flexion": 0, ...shoulders({ up: 2 * lift }) }];
    return standingCase(`distress-sigh-${mood}`, 0.3 + inhale + PAUSE + exhale + recover + 0.3, () => [
      playRows("sighs", 0.3, [[0, none], [inhale, filled], [PAUSE, filled], [exhale, { ...face, "chest.flexion": slump, "head.flexion": slump, ...shoulders({ up: -slump }) }], [recover, none]]),
    ]);
  };
  return [
    sigh("relieved", [0.7, 1.4, 0.5], [4, 3], { ...pair({ mouthSmile: 0.3 }), mouthFunnel: 0.15 }),
    // The eyes roll up, sink shut or look down.
    sigh("exasperated", [0.6, 1, 0.4], [5, 3], { ...pair({ browDown: 0.35 }), mouthFunnel: 0.2, ...eyesDown(-14) }),
    sigh("weary", [0.8, 1.6, 0.6], [4, 4], { ...pair({ eyeBlink: 0.7 }), jawOpen: 0.1 }),
    sigh("wistful", [0.9, 1.5, 0.7], [3.5, 2], { ...eyesDown(10), mouthFunnel: 0.15 }),
  ];
}

/** A sharp breath in that stops there. */
function gasps(): readonly IStagedCase[] {
  const gasp = (name: string, face: playRows.IShown, [approach, lasts, recover]: readonly [number, number, number], [lift, recoil]: readonly [number, number], more: Pick<feltCase.IFelt, "touches" | "fingers"> = {}): IStagedCase =>
    feltCase(`distress-gasp-${name}`, { approach, lasts, recover, wears: { ...face, "chest.flexion": -lift, "head.flexion": -recoil, ...shoulders({ up: 2 * lift }) }, ...more });
  return [
    gasp("shock", BREATH_FACES.gaspShock, [0.2, 0.45, 0.6], [5, 4]), gasp("fear", BREATH_FACES.gaspFear, [0.18, 0.6, 0.7], [5, 6]), gasp("delight", BREATH_FACES.gaspDelight, [0.25, 0.3, 0.5], [4, 2]),
    // The hand has a way of its own to the mouth, so it takes longer than the breath.
    gasp("covered", BREATH_FACES.gaspShock, [0.35, 0.45, 0.6], [5, 4], { touches: [["rightPalm", "mouth", 50]], fingers: { right: FINGERS.eased } }),
  ];
}

/** A yawn behind a hand, and one with both arms stretched over the head. */
function yawns(): readonly IStagedCase[] {
  return [
    feltCase("distress-yawn", {
      approach: 1.5, lasts: 0.8, recover: 1, wears: { ...BREATH_FACES.yawn, "chest.flexion": -5, "head.flexion": -8, ...shoulders({ up: 6 }) }, touches: [["rightPalm", "mouth", 50]], fingers: { right: FINGERS.eased },
    }),
    handCase("distress-morning-stretch", {
      back: 1.4, wears: { ...BREATH_FACES.yawn, "chest.flexion": -6, "head.flexion": -8 },
      strokes: [{ arrives: 1.6, lasts: 1, hands: Object.fromEntries(SIDES.map((side) => [side, { fingers: FINGERS.flat, at: { out: limbs.arm(0.28), up: limbs.arm(1.29), ahead: limbs.arm(0.14), fingers: { x: 0, y: 1, z: 0 }, palm: { x: -1, y: 0, z: 0 } } }])) }],
      also: SIDES.map((side) => promised(`the ${side} wrist is over the crown`, here(), at("gesture/stroke0"), { type: "distance", from: onPart("a", "crown"), to: onPart("a", `${side}Wrist`), along: UP }, { least: 0 })),
    }),
  ];
}

/** Coughs after a short breath, some of them into a hand, and a throat that is cleared behind pressed lips. */
function coughs(): readonly IStagedCase[] {
  const cough = (name: string, face: playRows.IShown, [inhale, burst, settle, recover]: readonly [number, number, number, number], { count, jolt, covered }: { readonly count: number; readonly jolt: number; readonly covered: boolean }): IStagedCase =>
    feltCase(`distress-${name}`, {
      // The hand is there at the first jolt.
      approach: inhale + burst, lasts: count * (burst + settle) - burst, recover, wears: face,
      ...(covered ? { touches: [["rightPalm", "mouth", 50]] as const, fingers: { right: FINGERS.eased } } : {}),
      also: [playRows("jolts", feltCase.BEGIN + inhale, pulsed({ "chest.flexion": 0, "head.flexion": 0, ...shoulders({}) }, [{ "chest.flexion": jolt, "head.flexion": jolt, ...shoulders({ up: jolt / 2, ahead: jolt / 3 }) }], { count, seconds: burst + settle, rise: burst }))],
    });
  return [
    cough("cough-mild", BREATH_FACES.cough, [0.2, 0.15, 0.15, 0.4], { count: 1, jolt: 8, covered: true }), cough("cough-dry", BREATH_FACES.cough, [0.2, 0.13, 0.13, 0.5], { count: 2, jolt: 10, covered: true }),
    cough("cough-fit", BREATH_FACES.cough, [0.25, 0.12, 0.12, 0.8], { count: 3, jolt: 14, covered: true }), cough("clear-throat", BREATH_FACES.throat, [0.15, 0.09, 0.09, 0.4], { count: 2, jolt: 4, covered: false }),
  ];
}

/** The head goes back while it builds and is whipped ahead with shut eyes. */
function sneezes(): readonly IStagedCase[] {
  const builds: playRows.IShown = { ...pair({ eyeSquint: 0.6, noseSneer: 0.5, eyeBlink: 0, cheekSquint: 0 }), jawOpen: 0.35, browInnerUp: 0.3, "head.flexion": -15, "chest.flexion": -7.5, ...shoulders({ up: 9 }) };
  const breaks: playRows.IShown = { ...still(builds), ...pair({ eyeBlink: 1, cheekSquint: 0.7 }), jawOpen: 0.1, "head.flexion": 14, "chest.flexion": 14, ...shoulders({ up: 4, ahead: 8 }) };
  const [build, burst, recover] = [0.95, 0.18, 0.8];
  const sneeze = (name: string, count: number, covered: boolean): IStagedCase => {
    const rows = playRows("sneezes", feltCase.BEGIN, [[0, still(builds)], ...Array.from({ length: count }, (): readonly playRows.IRow[] => [[build, builds], [burst, breaks], [recover, still(builds)]]).flat()]);
    return covered ? touchCase(`distress-${name}`, { touches: [{ arrives: build, lasts: burst + 0.2, ends: [["rightPalm", "mouth", 50]], fingers: { right: FINGERS.eased } }], back: recover, also: [rows] })
      : standingCase(`distress-${name}`, feltCase.BEGIN + count * (build + burst + recover) + 0.3, () => [rows]);
  };
  return [sneeze("sneeze", 1, true), sneeze("sneeze-double", 2, false)];
}

/** The chest jumps, the eyes start and blink. */
function hiccup(): IStagedCase {
  const [jolts, snaps, settles] = [0.1, 0.25, 0.35];
  const jumped: playRows.IShown = { ...pair({ eyeWide: 0.3, eyeBlink: 0 }), jawOpen: 0.2, "chest.flexion": -4, "head.flexion": -4, ...shoulders({ up: 8 }) };
  return standingCase("distress-hiccup", 0.3 + jolts + snaps + settles + 0.3, () => [
    playRows("hiccups", 0.3, [[0, still(jumped)], [jolts, jumped], [snaps, { ...still(jumped), ...pair({ eyeBlink: 1 }) }], [settles, still(jumped)]]),
  ]);
}

/** Both hands on the place of a state of distress, one on either side of it, while the trunk guards it. */
function states(): readonly IStagedCase[] {
  const state = (name: string, wears: playRows.IShown, [approach, lasts, recover]: readonly [number, number, number], touches: touchCase.ITouch["ends"], also: readonly IAutoMovieStagingGroup[] = []): IStagedCase =>
    feltCase(`distress-${name}`, { approach, lasts, recover, wears, touches, fingers: { left: FINGERS.eased, right: FINGERS.eased }, also });
  /** Both palms on the sides of the right leg below its knee or over its ankle. */
  const clasps = (site: string, down: number, out: number): touchCase.ITouch["ends"] =>
    [["leftPalm", flank(site, "left", down, out), 45], ["rightPalm", flank(site, "right", down, out), 45]];
  const heaves = (from: number, count: number, seconds: number, peak: playRows.IShown): IAutoMovieStagingGroup => playRows("heaves", from, pulsed(still(peak), [peak], { count, seconds }));
  const ankle: IStagedCase = state("ankle-injury", { ...BREATH_FACES.pain, "spine.flexion": 45, "chest.flexion": 28 }, [0.9, 2.5, 1], clasps("rightShin", -0.16, 0.04));
  // Heaves come on top of the guard, so the joints that heave are not stated by it.
  return [
    state("stomach-clutch", { ...BREATH_FACES.pain, "spine.flexion": 20, "chest.flexion": 18, "head.flexion": 8, ...shoulders({ ahead: 8 }) }, [0.6, 2, 0.8], [["leftPalm", "spleen", 50], ["rightPalm", "liver", 50]]),
    state("choking", { ...BREATH_FACES.choke, "neck.flexion": 12, "head.flexion": -6, ...shoulders({ up: 10 }) }, [0.3, 2.5, 0.6], [["leftPalm", "leftNeck", 50], ["rightPalm", "rightNeck", 50]]),
    state("knee-injury", { ...BREATH_FACES.pain, "spine.flexion": 40, "chest.flexion": 25 }, [0.8, 2.5, 1], clasps("rightKnee", 0, 0.06)),
    ankle, asPerson(ankle, "f-small"), asPerson(ankle, "m-tall"),
    state("coughing-fit", { ...BREATH_FACES.cough, "spine.flexion": 8, "neck.flexion": 6 }, [0.4, 2, 1], [["rightPalm", "mouth", 50]], [heaves(0.7, 4, 0.5, { "chest.flexion": 12, "head.flexion": 8, ...shoulders({ up: 5 }) })]),
    state("nausea-retch", { ...BREATH_FACES.retch, "spine.flexion": 42, "neck.flexion": 15 }, [0.9, 2.7, 1.2], [["leftPalm", "leftKnee", 50], ["rightPalm", "rightKnee", 50]], [heaves(1.2, 3, 0.9, { "chest.flexion": 18, ...shoulders({ up: 6 }) })]),
  ];
}

/** Any place can hurt: the hand goes there and stays as long as it hurts. */
function hurts(): readonly IStagedCase[] {
  const hurt = (name: string, end: string, on: string, lasts: number, wears: playRows.IShown, also: readonly IAutoMovieStagingGroup[] = []): IStagedCase =>
    feltCase(`distress-${name}`, { approach: 0.6, lasts, recover: 0.8, wears, touches: [[`right${end}`, on, 45]], fingers: { right: FINGERS.eased }, also });
  return [
    hurt("hurt-shoulder", "Palm", "leftShoulderTop", 2, { ...BREATH_FACES.pain, "chest.flexion": 10, "neck.abduction": -8, ...shoulders({ up: 10, ahead: 4 }, ["left"]) }),
    // The back of the hand on the forehead, and three throbs of the head under it.
    hurt("hurt-throbbing-head", "HandBack", "forehead", 2.7, { ...BREATH_FACES.pain, "neck.flexion": 8 }, [
      playRows("throbs", 0.9, pulsed({ "head.flexion": 0 }, [{ "head.flexion": 6 }], { count: 3, seconds: 0.9, rise: 0.4 })),
    ]),
    hurt("pain-clutch-jaw", "Palm", "rightCheek", 1.5, { "neck.flexion": 6, "neck.abduction": 8 }),
  ];
}

/** The eyes turn down by degrees, or up by negative ones. */
function eyesDown(degrees: number): playRows.IShown {
  return { "leftEye.flexion": degrees, "rightEye.flexion": degrees };
}

/** The side of a leg beside a site on its front, metres down from it and out to that side. */
function flank(site: string, side: AutoMovieHumanSide, down: number, out: number): IAutoMovieFrameOffset {
  // The front looks ahead, so its +X goes to the right.
  const right: number = side === "right" ? 1 : -1;
  return { type: "offset", from: onPart("a", site), by: { position: { x: right * out, y: -0.05, z: down }, rotation: { x: 0, y: 0, z: -right * Math.SQRT1_2, w: Math.SQRT1_2 } } };
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
const UP = { x: 0, y: 1, z: 0 };

/** Seconds between the breath in and the breath out of a sigh. */
const PAUSE: number = 0.15;

/** Metres from the middle of an eye to its corners. */
const CORNER: number = 0.012;

/** Two slow sobs. */
const WEEPING: readonly [IBurst, ...IBurst[]] = [[1.2, 0.5, heaved(6)], [1.4, 0.6, heaved(7)]];
