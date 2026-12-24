import { AutoMovieMotionAttention } from "../../../templates/interaction/social/AutoMovieMotionAttention";
import type { AutoMovieHumanSide, IAutoMovieInstantReference } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { FACES } from "../../../internal/expression/FACES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import type { IStagedCase } from "./IStagedCase";
import { asPerson } from "./asPerson";
import { bodySeen as seen } from "./bodySeen";
import { chairArms } from "./chairArms";
import { companyCase } from "./companyCase";
import { floorWay } from "./floorWay";
import { footRaised } from "./footRaised";
import { footing } from "./footing";
import type { handAt } from "./handAt";
import { limbs } from "./limbs";
import { onSides } from "./onSides";
import { playRows } from "./playRows";
import { promised } from "./promised";
import { propAct } from "./propAct";
import { pulsed } from "./pulsed";
import { seatWay } from "./seatWay";
import { seated } from "./seated";
import { setCase } from "./setCase";
import { still } from "../../../internal/expression/still";
import { tilted } from "../../../internal/whole-body/tilted";
import { turnCase } from "./turnCase";
import { walkCase } from "./walkCase";

/**
 * Movements that tell an age: the careful ways between seat and feet of the old, hops, a twirl and
 * a tug at a sleeve of a child, the first steps of a toddler and a sudden end on the seat.
 *
 * All sizes, degrees and seconds are chosen.
 *
 * The armchair is a stool between two posts at the height of its arms, on which the hands bear.
 */
export function ageCases(): readonly IStagedCase[] {
  return [
    rises("armrests"), rises("thighs"), sits(), hops("left", "f-small"), hops("right", "m-tall"), twirl(), tugs(),
    ...(["f-small", "m-tall"] as const).map((person) => ({ ...asPerson(toddles(), person), name: `age-toddler-walk-${person}` })),
    ...(["f-small", "m-tall", "m-short-legged"] as const).map((person) => ({ ...asPerson(plops(), person), name: `age-plop-down-${person}` })),
  ];
}

/** Two bends ahead gather way, both hands bear until a second after the feet carry the body alone. */
function rises(push: "armrests" | "thighs"): IStagedCase {
  const pushing = { meets: push === "armrests" ? chairArms.palms() : chairArms.onThighs() };
  const hands = onSides({ fingers: FINGERS.eased });
  const sat = (ahead: number) => ({ ...seatWay.gathered(ahead), hands, ...pushing });
  const up = seatWay.risen();
  const bowed = { ...up, chest: limbs.legs({ z: 0.57 }) };
  const shown = seated(setCase(`age-careful-rise-${push}`, {
    positions: [
      { ...sat(0.05), name: "braced", arrives: 0.9 },
      ...[1, 2].flatMap((n) => [{ ...sat(0.13), name: `rock${n}`, arrives: 0.5 }, { ...sat(0.05), name: `rockBack${n}`, arrives: 0.5 }]),
      { ...sat(0.3), name: "seatOff", arrives: 0.6 }, { ...seatWay.rising(), hands, ...pushing, name: "halfway", arrives: 0.9 },
      // The arms of a chair are too low for hands over straight legs, and the trunk stays bent for them.
      { ...bowed, hands, ...pushing, name: "standing", arrives: 0.9 }, { ...bowed, hands, ...pushing, name: "released", arrives: 1 }, { ...up, name: "upright", arrives: 0.9 },
    ],
    contacts: [...seatWay.feet(), seatWay.bears({ from: "begin", to: "seatOff", sets: null })],
    balanced: [{ bodies: ["a"], from: "standing", to: null }],
    also: [
      seen.moved("sternum", "set/braced", "set/rock1", { least: limbs.leg(0.05) }, seen.AHEAD), seen.moved("sternum", "set/rock1", "set/rockBack1", { most: limbs.leg(-0.05) }, seen.AHEAD),
      seen.moved(onPart("a"), "set/seatOff", "set/standing", { least: limbs.leg(0.22) }, seen.UP),
    ],
  }));
  return push === "armrests" ? chairArms.beside(shown) : shown;
}

/** The hands bear before the seat does, and the way down takes its time. */
function sits(): IStagedCase {
  const hands = onSides({ fingers: FINGERS.eased });
  const meets = chairArms.palms();
  const on = { ...seatWay.sitting(), hands, meets };
  return chairArms.beside(seatWay.before(setCase("age-careful-sit", {
    positions: [
      { ...seatWay.lowering(0.4), hands, meets, name: "braced", arrives: 1.1 }, { ...seatWay.sitting(0.24), hands, meets, name: "seatContact", arrives: 1.9 },
      { ...on, name: "settled", arrives: 0.8 }, { ...on, name: "released", arrives: 0.6 }, { ...seatWay.sitting(), name: "rests", arrives: 0.6 },
    ],
    contacts: [...seatWay.feet(), seatWay.bears({ from: "seatContact", to: null, sets: "braced" })],
    balanced: [{ bodies: ["a"], from: "begin", to: "braced" }],
  })), -0.42);
}

/** Three hops on one foot while the other shank is folded behind. */
function hops(foot: AutoMovieHumanSide, person: "f-small" | "m-tall"): IStagedCase {
  const other: AutoMovieHumanSide = otherOf(foot);
  const middle: number = foot === "left" ? 0.09 : -0.09;
  const arms = onSides({ at: { out: limbs.arm(0.96), up: limbs.arm(0.03), ahead: limbs.arm(0.09), fingers: { x: 1, y: -0.2, z: 0 }, palm: { x: 0, y: -1, z: 0 } } });
  const folded = (z: number) => footRaised(other, limbs.legs({ y: 0.38, z: z - 0.33 }));
  const over = (z: number, y: number) => ({ hips: limbs.legs({ x: middle, y, z }), chest: limbs.legs({ x: middle, z: z + 0.03 }), arms: HANGING, hands: arms });
  const each = [1, 2, 3].flatMap((n) => {
    const z: number = n * HOP;
    return [
      { ...over(z - HOP + 0.055, 0.02), feet: [folded(z - HOP)], name: `leave${n}`, arrives: 0.14 },
      // Free fall rises by g t² / 8 to the middle of its time.
      { name: `land${n}`, arrives: 0.24, hips: null, chest: limbs.legs({ x: middle, z }), arms: HANGING, hands: arms, feet: [folded(z)] },
      { ...over(z, -0.11), feet: [folded(z)], name: `bent${n}`, arrives: 0.12 },
    ];
  });
  const on = (part: "Heel" | "ToePads", z: number, from: string, to: string | null) => footing(`${foot}${part}`, limbs.legs({ z }), { from, to, sets: null });
  return { ...asPerson(setCase(`age-hop-${foot}`, {
    positions: [
      { name: "gather", arrives: 0.3, hips: limbs.legs({ x: middle }), arms: HANGING }, { ...over(0, -0.11), feet: [folded(0)], name: "tuck", arrives: 0.3 }, ...each,
      { hips: limbs.legs({ x: middle, z: 3 * HOP }), arms: HANGING, name: "gathers", arrives: 0.3 }, { hips: limbs.legs({ z: 3 * HOP }), arms: HANGING, name: "stood", arrives: 0.3 },
    ],
    contacts: [
      ...FOOT_PARTS.map((part) => footing(`${other}${part}`, {}, { from: "begin", to: "gather", sets: null })), on("Heel", 0, "begin", "tuck"), on("ToePads", 0, "begin", "leave1"),
      ...[1, 2, 3].map((n) => on("ToePads", n * HOP, `land${n}`, n === 3 ? null : `leave${n + 1}`)), { ...on("Heel", 3 * HOP, "gathers", null), sets: "bent3" },
      ...FOOT_PARTS.map((part) => footing(`${other}${part}`, limbs.legs({ z: 3 * HOP }), { from: "stood", to: null, sets: "gathers" })),
    ],
    balanced: [{ bodies: ["a"], from: "begin", to: "gather" }, { bodies: ["a"], from: "stood", to: null }],
    also: [
      ...[1, 2, 3].map((n) => promised(`hop ${n} leaves the ground`, here(), at(`set/leave${n}`, 0.12), { type: "distance", from: onPart("ground", "top"), to: onPart("a", `${foot}Sole`), along: seen.UP }, { least: limbs.leg(0.033) })),
      seen.bent(`${other}LowerLeg`, ["set/leave1", "set/land3"], 55, 130),
    ],
  }), person), name: `age-hop-${foot}` };
}

/** Once round to the left on small steps, with both arms out. */
function twirl(): IStagedCase {
  const arms = onSides({ at: { out: limbs.arm(1.13), up: limbs.arm(0.21), ahead: 0, fingers: { x: 1, y: 0, z: 0 }, palm: { x: 0, y: -1, z: 0 } } });
  return turnCase("age-twirl", { steps: [["left", 90, 0.35], ["right", 180, 0.3], ["left", 270, 0.3], ["right", 360, 0.3], ["left", 360, 0.35]], hands: arms, wears: FACES.grin, back: 0.6 });
}

/** The sleeve of a grown person is pulled three times, whose face the child looks up at. */
function tugs(): IStagedCase {
  const [count, cycle] = [3, 0.45];
  const cuff = onPart("b", "leftWrist");
  const taken = at("takes/brought");
  return companyCase("age-tug-sleeve", {
    seconds: 3.6, persons: [{ id: "a", person: "f-small" }, { id: "b", at: { x: 0.1, y: 0, z: 0.5 }, facing: 180 }],
    does: () => [
      propAct.shapes("pinches", BEGIN, "right", FINGERS.pinched, 0.6, count * cycle + 0.3),
      propAct.brings("takes", BEGIN, [propAct.comes(onPart("a", "rightIndexPad"), facing(cuff), 0.7, tilted(60))], count * cycle),
      AutoMovieMotionAttention.eyes({ body: "a", id: "looks", location: here(), from: BEGIN, toward: onPart("b", "noseBridge"), arrives: 0.6, lasts: null }),
      // The arm goes down with each pull and comes back with it.
      AutoMovieMotionReach.repeat({
        id: "gives", location: here(), from: taken, touches: [], period: { least: cycle, most: cycle }, count,
        places: [{ end: onPart("b", "leftPalm"), target: shifted(held(onPart("b", "leftPalm"), taken), limbs.arms({ z: 0.09 }, "b")), share: 0.45, sets: 1 }, { end: onPart("b", "leftPalm"), target: held(onPart("b", "leftPalm"), taken), share: 1, sets: null }],
      }),
      playRows("pleads", 0.9, [[0, still(FACES.imploring)], [0.3, FACES.imploring], [count * cycle, FACES.imploring], [0.5, still(FACES.imploring)]]),
      propAct.home(at("takes/end"), "right", 0.6),
    ],
  });
}

/** Wide and flat steps with both hands beside the ears, the trunk rolling, and one near fall. */
function toddles(): IStagedCase {
  const up: handAt.IPlace = { out: limbs.arm(0.56), up: limbs.arm(0.61), ahead: limbs.arm(0.21), fingers: { x: 0.2, y: 1, z: 0.2 }, palm: { x: 0, y: 0, z: 1 } };
  const rolls = (degrees: number): playRows.IShown => ({ "spine.abduction": degrees });
  return walkCase("toddler", {
    step: 0.22, seconds: 0.55, steps: 8, wide: 0.05, lift: 0.06, bobs: 0.01, shared: 0.35, wears: FACES.alert, strays: [[0, 0], [0.03, -0.02], [0, 0.03], [-0.03, 0], [0.02, 0.02]],
    hands: () => ({ at: up, fingers: FINGERS.eased }),
    also: [
      playRows("rolls", 1.2, pulsed(rolls(0), [rolls(5), rolls(-5)], { count: 6, seconds: 0.55 })),
      playRows("totters", 1.8, [[0, { "chest.flexion": 0, "head.flexion": 0 }], [0.2, { "chest.flexion": 9, "head.flexion": -6 }], [0.1, { "chest.flexion": 9, "head.flexion": -6 }], [0.3, { "chest.flexion": 0, "head.flexion": 0 }]]),
      ...SIDES.map((side) => seen.past(`${side}Palm`, `${side}ShoulderTop`, seen.UP, ["walk/land2", "walk/land6"], { least: 0 })),
    ],
  });
}

/** The legs give way, and the seat takes the fall behind feet that stay. */
function plops(): IStagedCase {
  const down = { hips: null, chest: limbs.legs({ z: -0.38 }), arms: [40, 10] } as const;
  return setCase("age-plop-down", {
    positions: [{ ...down, name: "seatContact", arrives: 0.45 }, { ...down, chest: limbs.legs({ z: -0.55 }), name: "settles", arrives: 0.4 }, { ...down, chest: limbs.legs({ z: -0.55 }), name: "rests", arrives: 0.6 }],
    contacts: [...seatWay.feet(), floorWay.lain("seat", { from: "seatContact", to: null, sets: "still" })], balanced: [],
    also: SIDES.map((side) => seen.past(`${side}Knee`, onPart("a", `${side}UpperLeg`), seen.UP, "set/rests", { least: limbs.leg(0.05) })),
  });
}

const BEGIN: IAutoMovieInstantReference = at(STAGE_START.id, 0.3);
const HANGING = [0, 5] as const;

/** Legs of one hop. */
const HOP: number = 0.27;
