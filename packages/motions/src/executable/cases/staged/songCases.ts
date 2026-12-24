import { AutoMovieArchetypeCraftTool, AutoMovieArchetypeMicrophone, AutoMovieArchetypeWindInstrument } from "@automovie/archetypes";
import type { IAutoMovieStagingStatement } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionClosing } from "../../../primitives/closing/AutoMovieMotionClosing";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionGrappling } from "../../../templates/interaction/grappling/AutoMovieMotionGrappling";
import { AutoMovieMotionHandling } from "../../../templates/interaction/handling/AutoMovieMotionHandling";
import type { IStagedCase } from "./IStagedCase";
import { barGrip } from "./barGrip";
import { companyCase } from "./companyCase";
import { graspOf } from "./graspOf";
import { handShown } from "./handShown";
import { inHand } from "./inHand";
import { pair } from "../../../internal/expression/pair";
import { playRows } from "./playRows";
import { promised } from "./promised";
import { propAct } from "./propAct";
import { upright } from "./upright";
import { voiceOf } from "./voiceOf";
import { says } from "./says";

/**
 * A baton beats bars of several meters, wind instruments sound at the lips under the fingers, and
 * singers hold a microphone or tip one on its stand at full voice.
 *
 * All places, seconds and weights of the face are chosen.
 *
 * The keys of a flute and of a saxophone and the valves of a trumpet go down with the finger that is on them.
 */
export function songCases(): readonly IStagedCase[] {
  const four: readonly IBeat[] = [DOWN, INWARD, OUT, LIFT];
  return [
    conducted("2-4", 96, [DOWN, LIFT]), conducted("3-4", 96, [DOWN, OUT, LIFT]), ...[60, 96, 140].map((tempo) => conducted("4-4", tempo, four)),
    conducted("5-4", 96, [DOWN, INWARD, [0.6, -0.1], OUT, LIFT]), conducted("7-8", 96, [DOWN, [-0.2, -0.6], INWARD, [0.6, -0.1], OUT, [-0.7, 0], LIFT]),
    // Each beat of four has three parts: the beat itself and two small ones that go up from it.
    conducted("12-8", 140, four.flatMap(([inward, up]): readonly IBeat[] => [[inward, up], [0.8 * inward, up + 0.2], [0.9 * inward, up + 0.1]])),
    blown("flute"), blown("saxophone"), blown("trumpet"), sung(), onStand("quiet-first", 1), onStand("belt-first", 0),
  ];
}

/** Where a beat lies in the figure, in halves of its size, inward and up. */
type IBeat = readonly [inward: number, up: number];

/** The first beat is the lowest one, the last one goes up, and those between go to the sides. */
const DOWN: IBeat = [0, -1];
const INWARD: IBeat = [0.9, -0.4];
const OUT: IBeat = [-1, -0.3];
const LIFT: IBeat = [-0.2, 0.7];

/** The tip of the baton is at the place of each beat when the beat comes, for one bar at so many beats a minute. */
function conducted(meter: string, tempo: number, beats: readonly IBeat[]): IStagedCase {
  const [size, seconds, centre] = [0.14, 60 / tempo, { x: -0.2, y: 1.25, z: 0.4 }];
  // The baton runs along the `+Y` of this frame.
  const tip = shifted(onPart("baton", "tip"), undefined, turnedBy("x", 90));
  const [first, ...others] = [LIFT, ...beats].map(([inward, up], index) =>
    propAct.comes(tip, shifted(worldAt({ x: centre.x + size * inward, y: centre.y + size * up, z: centre.z }), undefined, turnedBy("x", 80)), index === 0 ? 0.45 : seconds, propAct.nearly(20)));
  return companyCase(`music-conduct-${meter}-at-${tempo}`, {
    seconds: 0.3 + 0.45 + (beats.length + 0.6) * seconds, things: () => [inHand.loose(AutoMovieArchetypeCraftTool.create({ location: here(), id: "baton", kind: "baton", radius: 0.004, length: 0.35, mass: 0.015 }))],
    does: () => [
      inHand.holds("baton", barGrip.join("right", { on: onPart("baton", "grip"), radius: 0.004, hold: "firm" })), handShown({ shape: "pinched", from: STAGE_START, lasts: null }),
      propAct.passes("beats", at(STAGE_START.id, 0.3), [first!, ...others]),
    ],
  });
}

/** Where the lips, the left hand and the fingers of the right hand are on each instrument. */
const HORNS = { flute: ["embouchure", "leftKeyRow", "rightKey"], saxophone: ["mouthpiece", "leftKeys", "rightKey"], trumpet: ["mouthpiece", "leftGrip", "valve"] } as const;

/** Degrees by which a key turns down, and metres by which a valve goes down. */
const DOWNS = { flute: 8, saxophone: 10, trumpet: AutoMovieArchetypeWindInstrument.REFERENCE.trumpet.valveTravel } as const;

/** A key goes down as a finger comes on it, and up again as the finger leaves. */
function pressed(kind: keyof typeof HORNS, count: number, notes: readonly voiceOf.INote[]): IAutoMovieStagingStatement {
  const of: string = `${HORNS[kind][2]}${count}${kind === "trumpet" ? "" : "Hinge"}`;
  const row = (when: number, value: number) => ({ when, values: [{ of, value }] as const });
  const rows = notes.flatMap(([, start, lasts], index) => {
    const before: voiceOf.INote | undefined = notes[index - 1];
    return [row(start - (before === undefined ? 0 : before[1] + before[2]), 0), row(PRESS, DOWNS[kind]), row(lasts - 2 * PRESS, DOWNS[kind]), row(PRESS, 0)];
  });
  return AutoMovieMotionPosture.play({ id: `horn ${of} goes`, location: here(), from: STAGE_START, body: "horn", pace: { type: "keyed" }, keys: [row(0, 0), ...rows] });
}

/** Seconds in which a key goes down. */
const PRESS: number = 0.04;

/** Two bars whose beats are fingered with the first, with the first two, with no, and with the second key. */
function blown(kind: "flute" | "saxophone" | "trumpet"): IStagedCase {
  const [lead, beat] = [1.2, 60 / 96];
  const [mouthpiece, left, key] = HORNS[kind];
  const down = (count: number, beats: readonly number[]): readonly voiceOf.INote[] => [0, 4].flatMap((bar) => beats.map((index) => [onPart("horn", `${key}${count}`), lead + (bar + index) * beat, 0.6 * beat] as const));
  const arch = (degrees: number) => ({ "chest.flexion": degrees });
  return companyCase(`ensemble-wind-${kind}`, {
    seconds: lead + 8 * beat + 0.8,
    things: () => [inHand.placed(placeModel({ declaration: AutoMovieArchetypeWindInstrument.create({ location: here(), id: "horn", kind, ...AutoMovieArchetypeWindInstrument.REFERENCE[kind] }), at: { x: 0, y: 0, z: 0 } }))],
    does: () => [
      // The left hand has it from the begin on, and brings it to the lips.
      inHand.holds("horn", barGrip.join("left", { on: onPart("horn", left), radius: 0.013, hold: "firm" })), handShown({ side: "left", shape: "rounded", from: STAGE_START, lasts: null }), handShown({ shape: "rounded", from: STAGE_START, arrives: 0.5, lasts: null }),
      AutoMovieMotionHandling.bring({
        id: "raises", location: here(), from: at(STAGE_START.id, 0.3), stays: 8 * beat + 0.3,
        brings: [{ end: onPart("horn", mouthpiece), target: facing(onPart("a", "mouth")), arrives: 0.6, hold: { turnX: { type: "bounded", least: -40, most: 40 }, turnY: { type: "bounded", least: -40, most: 40 }, turnZ: { type: "bounded", least: -40, most: 40 } }, stance: UNSTATED }],
      }),
      AutoMovieMotionHandling.play({ id: "plays", location: here(), from: STAGE_START, supports: [], voices: [voiceOf("Index", onPart("a", "rightIndexPad"), down(1, [0, 1])), voiceOf("Middle", onPart("a", "rightMiddlePad"), down(2, [1, 3]))], stance: UNSTATED }),
      pressed(kind, 1, down(1, [0, 1])), pressed(kind, 2, down(2, [1, 3])),
      // The trunk bends back on the first beat of each bar.
      playRows("arches", lead - 0.4, [[0, arch(0)], [0.4, arch(-6)], [2 * beat, arch(0)], [2 * beat - 0.3, arch(0)], [0.3, arch(-6)], [2 * beat, arch(0)]]),
      playRows("blows", lead - 0.2, [[0, { mouthPucker: 0, cheekPuff: 0 }], [0.2, { mouthPucker: 0.5, cheekPuff: kind === "trumpet" ? 0.3 : 0.05 }], [8 * beat, { mouthPucker: 0.5, cheekPuff: kind === "trumpet" ? 0.3 : 0.05 }], [0.3, { mouthPucker: 0, cheekPuff: 0 }]]),
    ],
  });
}

/** Mouth and brows of a phrase, softly and at full voice. */
const SOFT: playRows.IShown = { jawOpen: 0.25, browInnerUp: 0.3, ...pair({ mouthStretch: 0.05 }) };
const FULL: playRows.IShown = { jawOpen: 0.7, browInnerUp: 0.6, ...pair({ mouthStretch: 0.3 }) };
const SHUT: playRows.IShown = { jawOpen: 0, browInnerUp: 0, ...pair({ mouthStretch: 0 }) };

/** Two phrases of two and a half seconds each, one of them at full voice. */
function phrases(start: number, change: number, belted: 0 | 1): readonly IAutoMovieStagingStatement[] {
  const [first, second] = belted === 0 ? [FULL, SOFT] : [SOFT, FULL];
  return [
    playRows("sings", start - 0.3, [[0, SHUT], [0.3, first], [2.5, first], [change, second], [2.5, second], [0.4, SHUT]]),
    // The words change a mouth that the note holds open.
    ...[start, start + 2.5 + change].map((second_, index) => says(`words${index}`, "a", at(STAGE_START.id, second_), 2.5, 0.5)),
  ];
}

/** The head of the microphone is some centimetres off the lips, and farther at full voice. */
function sung(): IStagedCase {
  const head = onPart("mic", "head");
  const off = (metres: number, arrives: number) => propAct.comes(head, facing(shifted(onPart("a", "mouth"), { y: metres })), arrives, propAct.nearly(50));
  return companyCase("ensemble-sing-handheld", {
    seconds: 0.3 + 0.8 + 2.5 + 0.6 + 2.5 + 1,
    things: () => [inHand.placed(placeModel({ declaration: AutoMovieArchetypeMicrophone.create({ location: here(), id: "mic", kind: "handheld", ...AutoMovieArchetypeMicrophone.REFERENCE.handheld }, 1), at: { x: 0, y: 0, z: 0 } }))],
    does: () => [
      inHand.round("right", "mic", "grip", 0.017), handShown({ shape: "gripped", from: STAGE_START, lasts: null }), ...phrases(1.1, 0.6, 1),
      propAct.brings("softly", at(STAGE_START.id, 0.3), [off(0.04, 0.8)], 2.5), propAct.brings("loudly", at("softly/end"), [off(0.1, 0.6)], 2.5), propAct.home(at("loudly/end"), "right", 0.9),
    ],
  });
}

/** The clip of a straight stand on a round base is so high, and how long a microphone is that stands in it. The sizes of the tubes and of the clip are chosen. */
const STAND = {
  height: 1.3,
  sizes: { minHeight: 0.87, maxHeight: 1.575, baseDiameter: 0.25, baseHeight: 0.03, lower: 0.025, upper: 0.019, overlap: 0.08, clip: 0.04, clipWidth: 0.03 },
} as const;
const MIC: number = 0.1805;

/** Both hands are on the stand, which tips over its foot toward the singer at full voice. */
function onStand(name: string, belted: 0 | 1): IStagedCase {
  const [height, z, change] = [STAND.height, 0.45, 0.8];
  const foot: number = STAND.sizes.baseDiameter / 2;
  const top = onPart("stand", "mount");
  // It tips over the edge of its base that is nearer to the singer.
  const stands = (degrees: number, arrives: number) => {
    const angle: number = (degrees * Math.PI) / 180;
    return propAct.comes(top, worldAt({ x: 0, y: height * Math.cos(angle) + foot * Math.sin(angle), z: z - foot + foot * Math.cos(angle) - height * Math.sin(angle) }), arrives);
  };
  const holds = (side: "left" | "right", y: number): AutoMovieMotionClosing.IGrip => {
    const { a, b, hold } = barGrip.join(side, { on: upright(shifted(top, { y: y - height }), side), radius: STAND.sizes.upper / 2 });
    return { grip: { a: b, b: a, hold }, closes: graspOf({ side, on: "stand" }) };
  };
  const lasts: number = 2.5 + change + 2.5;
  return companyCase(`ensemble-sing-stand-${name}`, {
    seconds: 0.3 + 0.8 + 0.1 + lasts + 1.2, things: () => [
      inHand.lying(AutoMovieArchetypeMicrophone.create({ location: here(), id: "stand", kind: "straightStand", ...STAND.sizes }, 1), { at: { x: 0, y: 0, z }, values: [{ of: "height", value: height - STAND.sizes.minHeight }, { of: "heightClutch", value: 0 }] }),
      inHand.loose(AutoMovieArchetypeMicrophone.create({ location: here(), id: "mic", kind: "handheld", ...AutoMovieArchetypeMicrophone.REFERENCE.handheld }, 1)),
    ],
    does: () => [
      AutoMovieMotionContact.rest({ id: "the foot stays", location: here(), from: STAGE_START, arrives: 0, lasts: null, a: worldAt({ x: 0, y: 0, z: z - foot }), b: facing(shifted(top, { y: -height, z: -foot })), hold: { turnX: { type: "open" }, turnZ: { type: "bounded", least: -1, most: 1 } }, stance: UNSTATED }),
      inHand.holds("mic", { a: onPart("mic", "head"), b: shifted(top, { y: STAND.sizes.clip + MIC }) }),
      AutoMovieMotionGrappling.clinch({ id: "holds", location: here(), from: at(STAGE_START.id, 0.3), holds: [holds("right", height - 0.08), holds("left", height - 0.3)], arrives: 0.8, loads: 0.1, lasts, stance: UNSTATED, returns: [] }),
      ...phrases(1.2, change, belted),
      propAct.brings("the first phrase", STAGE_START, [stands(belted === 0 ? 6 : 0, 1.2)], 2.5), propAct.brings("the second phrase", at("the first phrase/end"), [stands(belted === 0 ? 0 : 6, change)], 2.5),
      propAct.keeps("stands again", at("the second phrase/end"), stands(0, 0.8)),
      promised("it is nearer at full voice", here(), at(`the ${belted === 0 ? "first" : "second"} phrase/brought`), { type: "distance", from: worldAt({ x: 0, y: height, z }), to: top, along: { x: 0, y: 0, z: -1 } }, { least: 0.13, most: 0.17 }),
    ],
  });
}
