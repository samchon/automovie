import { AutoMovieMotionAttention } from "../../../templates/interaction/social/AutoMovieMotionAttention";
import type { AutoMovieHumanSide, IAutoMovieStagingStatement } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { held } from "../../../internal/statement/held";
import { keptFrom } from "../../../internal/statement/keptFrom";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { worldAt } from "../../../internal/test/staging/worldAt";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { FACES } from "../../../internal/expression/FACES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import { beat } from "../../../internal/whole-body/beat";
import { footRaised } from "./footRaised";
import { footing } from "./footing";
import type { handAt } from "./handAt";
import { handCase } from "./handCase";
import { hopping } from "./hopping";
import { limbs } from "./limbs";
import { onSides } from "./onSides";
import { playRows } from "./playRows";
import { promised } from "./promised";
import { still } from "../../../internal/expression/still";
import { swung } from "./swung";
import { shoulders } from "../../../internal/expression/shoulders";
import { facing } from "../../../internal/statement/facing";
import { tilted } from "../../../internal/whole-body/tilted";
import { touchCase } from "./touchCase";

/**
 * Triumph, joy, rage, shyness, shame and welcome of the whole body.
 *
 * All places, degrees and seconds are chosen.
 */
export function emoteCases(): readonly IStagedCase[] {
  return [...triumphs(), ...joys(), ...rages(), shy(), ashamed(), ...welcomes()];
}

/** Both fists shake over the head and stay up. */
function triumphs(): readonly IStagedCase[] {
  const shaken = (name: string, near: Pick<handAt.IPlace, "out" | "up" | "ahead">, far: Pick<handAt.IPlace, "out" | "up" | "ahead">, [first, second]: readonly [handAt.IPlace["fingers"], handAt.IPlace["fingers"]]): IStagedCase => {
    const [count, palm] = [4, { x: -0.3, y: 0, z: 1 }];
    return handCase(`emote-victory-${name}`, {
      strokes: swung({ hands: onSides({ fingers: FINGERS.fist, at: { ...near, fingers: first, palm } }) }, { hands: onSides({ at: { ...far, fingers: second, palm } }) }, { arrives: 0.35, count, cycle: 0.28, rests: 0.8 }),
      wears: { ...FACES.grin, "chest.flexion": -8, "head.flexion": -12 }, back: 0.6,
      also: ["stroke0", `stroke${2 * count}`].flatMap((stroke) => over(stroke, 0.15)),
    });
  };
  return [
    // The arms make a V.
    shaken("standing", { out: 0.44, up: 0.7, ahead: 0.07 }, { out: 0.47, up: 0.61, ahead: 0.11 }, [{ x: 0.35, y: 1, z: 0 }, { x: 0.25, y: 1, z: 0.2 }]),
    // They go straight up.
    spun(),
    shaken("overhead", { out: 0.18, up: 0.77, ahead: 0.03 }, { out: 0.18, up: 0.7, ahead: 0.1 }, [UP, { x: 0, y: 1, z: 0.2 }]),
  ];
}

/** One whole turn in the air under both fists. */
function spun(): IStagedCase {
  const [crouch, push, apex, recover] = [0.4, 0.24, 0.35, 0.7];
  const flies: number = hopping.airtime(apex);
  const wears: playRows.IShown = { ...FACES.grin, "head.flexion": -6 };
  return handCase("emote-victory-spinning", {
    stands: () => hopping({ crouches: [BEGIN, crouch], sinks: limbs.leg(0.2), pushes: push, apex, settles: recover, turns: 1 }), back: recover,
    strokes: [
      { arrives: crouch, hands: onSides({ fingers: FINGERS.fist, at: { out: limbs.arm(0.35), up: limbs.arm(-0.3), ahead: limbs.arm(0.35), fingers: { x: 0, y: 0.4, z: 1 }, palm: { x: -1, y: 0, z: 0 } } }) },
      { arrives: push, lasts: flies, hands: onSides({ at: { out: limbs.arm(0.35), up: limbs.arm(1.25), ahead: limbs.arm(0.05), fingers: UP, palm: { x: -0.3, y: 0, z: 1 } } }) },
    ],
    also: [playRows("rejoices", BEGIN, [[0, still(wears)], [crouch, still(wears)], [push, wears], [flies, wears], [recover, still(wears)]]), ...over("stroke1", 0.15)],
  });
}

/** Hands clasped low before the body, raised shoulders, and a head that is lowered and turned away. */
function shy(): IStagedCase {
  return handCase("emote-shy", {
    back: 0.7, wears: { ...FACES.sheepish, "head.flexion": 12, "head.twist": -14, "head.abduction": 6, "chest.flexion": 4, "spine.twist": -4, ...shoulders({ up: 12, ahead: 6 }) },
    strokes: [{
      arrives: 0.6, lasts: 1.6, meets: [["rightPalm", facing(onPart("a", "leftHandBack")), tilted(50)]],
      hands: { left: { fingers: FINGERS.clasped, at: { out: 0, up: limbs.arm(-0.7), ahead: limbs.arm(0.3), fingers: { x: -0.6, y: -0.8, z: 0.1 }, palm: { x: 0, y: 0, z: -1 } } }, right: { fingers: FINGERS.clasped } },
    }],
  });
}

/** Both palms hide the face, and the back and the shoulders close over them. */
function ashamed(): IStagedCase {
  return touchCase("emote-ashamed", {
    touches: [{ arrives: 0.7, lasts: 1.6, ends: [["leftPalm", "leftCheek", 50], ["rightPalm", "rightCheek", 50]], fingers: { left: FINGERS.flat, right: FINGERS.flat } }], back: 0.8,
    wears: { ...FACES.aching, "head.flexion": 20, "neck.flexion": 8, "chest.flexion": 10, ...shoulders({ up: 6, ahead: 12 }) },
  });
}

/** The hands swing from behind the hips to over the head, and both feet leave the ground. */
function joys(): readonly IStagedCase[] {
  return ([
    ["glad", { crouch: 0.35, sinks: limbs.leg(0.13), push: 0.22, apex: 0.18, recover: 0.6 }, { ...FACES.smile, "chest.flexion": -6, "head.flexion": -8 }],
    ["ecstatic", { crouch: 0.4, sinks: limbs.leg(0.2), push: 0.24, apex: 0.35, recover: 0.7 }, { ...FACES.grin, "chest.flexion": -10, "head.flexion": -14 }],
  ] as const).map(([manner, { crouch, sinks, push, apex, recover }, wears]) => {
    const flies: number = hopping.airtime(apex);
    return handCase(`emote-jump-for-joy-${manner}`, {
      stands: () => hopping({ crouches: [BEGIN, crouch], sinks, pushes: push, apex, settles: recover }), back: recover,
      strokes: [
        { arrives: crouch, hands: onSides({ fingers: FINGERS.eased, at: { out: 0.28, up: -0.3, ahead: -0.27, fingers: { x: 0.1, y: -0.8, z: -0.6 }, palm: { x: -1, y: 0, z: 0 } } }) },
        { arrives: push, lasts: flies, hands: onSides({ fingers: FINGERS.five, at: { out: 0.4, up: 0.72, ahead: 0.08, fingers: { x: 0.3, y: 1, z: 0 }, palm: { x: -0.2, y: 0, z: 1 } } }) },
      ],
      also: [
        playRows("rejoices", BEGIN, [[0, still(wears)], [crouch, still(wears)], [push, wears], [flies, wears], [recover, still(wears)]]),
        ...SIDES.map((side) => promised(`the ${side} hand is behind the hips`, here(), at("gesture/stroke0"), { type: "distance", from: onPart("a"), to: onPart("a", `${side}Palm`), along: AHEAD }, { most: -0.08 })),
        ...over("stroke1", 0.15),
      ],
    });
  });
}

/**
 * The fists shake, then one foot stamps where it stood, and with each stamp the neck throws the
 * head ahead while the face stays level.
 */
function rages(): readonly IStagedCase[] {
  const raged = (manner: string, side: AutoMovieHumanSide, { near, far, shakes, arrives, stamps, lift, load, stamp, rest, thrust, leans, hold, back }: IRage): IStagedCase => {
    const [count, cycle] = shakes;
    const each: readonly number[] = Array.from({ length: stamps }, (_, index) => index);
    const root = held(onPart("a"), STAGE_START);
    // The standing foot is on the other side.
    const hips = (x: number): IAutoMovieMotionPlacing => ({ frame: onPart("a"), in: root, place: { x: side === "right" ? x : -x }, spread: { distance: 0.02, angle: 5 } });
    const foot = (part: string) => [`${side}Heel`, `${side}ToePads`].map((end) => ({ a: onPart("ground", "top"), b: onPart("a", end), hold: keptFrom(STAGE_START), ...spans(part), sets: null }));
    const spans = (index: string) => index === "first" ? { from: "begin", to: "loaded" } : { from: `stamp${index}`, to: Number(index) === stamps - 1 ? null : `rested${index}` };
    const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
    // The head leans back as far as the trunk leans forward, so the face looks ahead.
    const [chest, spine] = leans;
    const level: playRows.IShown = { ...FACES.stern, ...shoulders({ up: 10 }), "chest.flexion": chest, "spine.flexion": spine, "neck.flexion": 0, "head.flexion": -chest - spine };
    const thrown: playRows.IShown = { ...level, "neck.flexion": thrust, "head.flexion": -chest - spine - thrust };
    return handCase(`emote-tantrum-${manner}`, {
      back, strokes: swung({ hands: onSides({ fingers: FINGERS.fist, at: near }) }, { hands: onSides({ at: far }) }, { arrives, count, cycle, rests: load + stamps * (stamp + rest) + hold }),
      also: [
        playRows("rages", BEGIN, [[0, still(level)], [arrives, level], [count * cycle + load, level], ...each.flatMap((): readonly playRows.IRow[] => [[stamp, thrown], [rest, level]]), [hold, level], [back, still(level)]]),
        ...each.map((index) => promised(`the head is thrown ahead at stamp ${index}`, here(), at(`stamps/stamp${index}`),
          { type: "distance", from: held(onPart("a", "head"), at(index === 0 ? "stamps/loaded" : `stamps/rested${index - 1}`)), to: onPart("a", "head"), along: AHEAD }, { least: 0.005 })),
      ],
      stands: () => [AutoMovieMotionPassage.course({
        id: "stamps", location: here(), from: STAGE_START, balanced: [{ bodies: ["a"], from: "begin", to: null }],
        beats: [
          beat("shaken", BEGIN + arrives + count * cycle), beat("loaded", load, { root: hips(0.09), sets: "shaken" }),
          ...each.flatMap((index) => [
            beat(`lifted${index}`, stamp / 2, { named: [footRaised(side, { x: 0, y: lift, z: 0 })], sets: index === 0 ? "loaded" : `rested${index - 1}` }),
            beat(`stamp${index}`, stamp / 2), beat(`rested${index}`, rest, { root: hips(0.09) }),
          ]),
          beat("vented", hold, { root: hips(0) }),
        ],
        contacts: [
          ...["Heel", "ToePads"].map((part) => ({ a: onPart("ground", "top"), b: onPart("a", `${other}${part}`), hold: keptFrom(STAGE_START), from: "begin", to: null, sets: null })),
          ...foot("first"), ...each.flatMap((index) => foot(String(index))),
        ],
      })],
    });
  };
  const raised = { ahead: 0.2, palm: { x: -0.8, y: 0, z: -0.4 } };
  const low = { ahead: 0.02, palm: { x: -1, y: 0, z: 0 } };
  return [
    // Beside oneself.
    raged("stamping", "right", {
      near: { ...raised, out: 0.24, up: 0.09, fingers: { x: 0, y: 1, z: 0.1 } }, far: { ...raised, out: 0.24, up: 0.05, ahead: 0.22, fingers: { x: 0, y: 1, z: 0.35 } },
      shakes: [4, 0.22], arrives: 0.3, stamps: 3, lift: 0.18, load: 0.22, stamp: 0.32, rest: 0.12, thrust: 14, leans: [6, 10], hold: 0.6, back: 0.7,
    }),
    // Held in, with the fists at the sides.
    raged("seething", "left", {
      near: { ...low, out: 0.29, up: -0.35, fingers: { x: 0.1, y: -1, z: 0.1 } }, far: { ...low, out: 0.31, up: -0.34, fingers: { x: 0.15, y: -1, z: 0.1 } },
      shakes: [6, 0.16], arrives: 0.35, stamps: 1, lift: 0.12, load: 0.25, stamp: 0.34, rest: 0.2, thrust: 10, leans: [0, 6], hold: 0.8, back: 0.8,
    }),
  ];
}

/** How somebody rages. */
interface IRage {
  /** Both ends of a shake of the fists. */
  readonly near: handAt.IPlace;
  readonly far: handAt.IPlace;

  /** How often they shake, and the seconds of one shake. */
  readonly shakes: readonly [count: number, cycle: number];

  /** Seconds until the fists are clenched. */
  readonly arrives: number;

  /** How often the foot stamps, and the metres by which it is lifted. */
  readonly stamps: number;
  readonly lift: number;

  /** Seconds in which the weight goes over, of a stamp up and down, and until the next one. */
  readonly load: number;
  readonly stamp: number;
  readonly rest: number;

  /** Degrees by which the neck throws the head ahead, and by which chest and spine lean. */
  readonly thrust: number;
  readonly leans: readonly [chest: number, spine: number];

  /** Seconds of the rage after the last stamp, and of the way back. */
  readonly hold: number;
  readonly back: number;
}

/** The left foot steps ahead and the arms open to a guest, on whom the eyes stay. */
function welcomes(): readonly IStagedCase[] {
  const chest: handAt.IPlace = { out: 0.38, up: -0.03, ahead: 0.23, fingers: { x: 0.4, y: 0.1, z: 1 }, palm: { x: -0.3, y: 1, z: 0.4 } };
  const wide: handAt.IPlace = { out: 0.54, up: 0.08, ahead: 0.21, fingers: { x: 0.9, y: 0.2, z: 0.6 }, palm: { x: -0.5, y: 0.4, z: 0.9 } };
  const guest: playRows.IShown = { ...FACES.smile, "spine.flexion": 4, "head.flexion": -3, "head.abduction": 5 };
  const welcomed = (name: string, place: handAt.IPlace, wears: playRows.IShown, eyes: number, { arrives, holds, back, step, share }: { readonly arrives: number; readonly holds: number; readonly back: number | null; readonly step: number; readonly share: number }): IStagedCase =>
    handCase(`emote-welcome-${name}`, {
      wears, back, strokes: [{ arrives, lasts: holds, hands: onSides({ fingers: FINGERS.eased, at: place }) }], stands: () => [stepping({ arrives, holds, back, step, share })],
      also: [
        AutoMovieMotionAttention.eyes({ body: "a", id: "eyes", location: here(), from: at(STAGE_START.id, BEGIN), toward: worldAt({ x: 0, y: eyes, z: 2 }), arrives: 0.3, lasts: arrives - 0.3 + holds }),
        promised("the body comes along", here(), at("steps/landed"), { type: "distance", from: held(onPart("a"), STAGE_START), to: onPart("a"), along: AHEAD }, { least: 0.6 * share * step }),
      ],
    });
  const steps = { arrives: 0.6, holds: 1.2, back: 0.7, step: 0.25, share: 0.5 };
  return [
    welcomed("guest", chest, guest, 1.6, steps),
    // The arms stay open for an embrace.
    welcomed("longLost", wide, { ...FACES.grin, "spine.flexion": 6, "chest.flexion": -6, "head.flexion": -4 }, 1.6, { arrives: 0.7, holds: 1, back: null, step: 0.34, share: 0.6 }),
    // The hands are low enough for a child to run into, on whom head and eyes look down.
    welcomed("low", { ...chest, up: -0.31, ahead: 0.31 }, { ...guest, "head.flexion": 10 }, 0.9, steps),
  ];
}

/** The act `steps`: the left foot goes ahead by a step, the hips by a share of it, and back again if stated. */
function stepping({ arrives, holds, back, step, share }: { readonly arrives: number; readonly holds: number; readonly back: number | null; readonly step: number; readonly share: number }): IAutoMovieStagingStatement {
  const root = held(onPart("a"), STAGE_START);
  const hips = (x: number, z: number): IAutoMovieMotionPlacing => ({ frame: onPart("a"), in: root, place: { x, z }, facing: 0, spread: { distance: 0.03, angle: 5 } });
  const swing: number = (arrives - LOAD) / 2;
  const parts = ["leftHeel", "leftToePads"];
  return AutoMovieMotionPassage.course({
    id: "steps", location: here(), from: STAGE_START,
    // It may fall a little into the step.
    balanced: [{ bodies: ["a"], from: "begin", to: "loaded" }, { bodies: ["a"], from: "landed", to: back === null ? null : "left" }, ...(back === null ? [] : [{ bodies: ["a"] as const, from: "home", to: null }])],
    beats: [
      beat("still", BEGIN), beat("loaded", LOAD, { root: hips(-0.05, 0), sets: "still" }),
      beat("lifted", swing, { named: [footRaised("left", { x: 0, y: 0.05, z: step / 2 })], sets: "loaded" }), beat("landed", swing, { root: hips(0, share * step), sets: "loaded" }),
      beat("left", holds, { root: hips(0, share * step) }),
      ...(back === null ? [] : [
        beat("raised", back / 2, { named: [footRaised("left", { x: 0, y: 0.05, z: step / 2 })], sets: "left" }), beat("home", back / 2, { root: hips(0, 0), sets: "left" }),
      ]),
    ],
    contacts: [
      ...["rightHeel", "rightToePads"].map((part) => ({ a: onPart("ground", "top"), b: onPart("a", part), hold: keptFrom(STAGE_START), from: "begin", to: null, sets: null })),
      ...parts.map((part) => ({ a: onPart("ground", "top"), b: onPart("a", part), hold: keptFrom(STAGE_START), from: "begin", to: "loaded", sets: null })),
      ...parts.map((part) => footing(part, { z: step }, { from: "landed", to: back === null ? null : "left", sets: null })),
      ...(back === null ? [] : parts.map((part) => footing(part, {}, { from: "home", to: null, sets: null }))),
    ],
  });
}

/** Both palms are over the head at a moment of the gesture. */
function over(moment: string, least: number): readonly IAutoMovieStagingStatement[] {
  return SIDES.map((side) => promised(`the ${side} hand is over the head at ${moment}`, here(), at(`gesture/${moment}`), { type: "distance", from: onPart("a", "head"), to: onPart("a", `${side}Palm`), along: UP }, { least }));
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
const UP = { x: 0, y: 1, z: 0 };
const AHEAD = { x: 0, y: 0, z: 1 };

/** Seconds of standing before a gesture. */
const BEGIN: number = 0.3;

/** Seconds in which the weight leaves the foot that steps. */
const LOAD: number = 0.3;
