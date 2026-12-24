import type { AutoMovieHumanSide, IAutoMovieStagingGroup, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";

import { OPEN } from "../../../internal/statement/OPEN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import { AutoMovieMotionForce } from "../../../primitives/outside/AutoMovieMotionForce";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { AXES } from "./AXES";
import { BREATH_FACES } from "./BREATH_FACES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import { SHOCKED } from "./SHOCKED";
import { beat } from "../../../internal/whole-body/beat";
import { bodySeen as seen } from "./bodySeen";
import { companyCase } from "./companyCase";
import { floorWay } from "./floorWay";
import { footRaised } from "./footRaised";
import { footing } from "./footing";
import { idleCase } from "./idleCase";
import { limbs } from "./limbs";
import { onSides } from "./onSides";
import { playRows } from "./playRows";
import { promised } from "./promised";
import { setCase } from "./setCase";
import type { sized } from "../../../internal/whole-body/sized";
import { stanceWay } from "./stanceWay";
import { standingCase } from "./standingCase";
import { standsStill } from "./standsStill";
import { still } from "../../../internal/expression/still";
import { tilted } from "../../../internal/whole-body/tilted";
import { tumbleWay } from "./tumbleWay";

type IContact = AutoMovieMotionPassage.ICourse.IContact;

/**
 * A person gives way to a fright, a push, a grab or a slap, ducks, dives for cover, is knocked down
 * or is thrown over somebody else's hip.
 *
 * All lengths, degrees, seconds and momenta are chosen.
 */
export function reactionCases(): readonly IStagedCase[] {
  return [
    ...THREATS.flatMap(([label, away]) => [
      gives(`reaction-flinch-${label}`, { way: away, lean: 12, shift: 0.06, seconds: FRIGHT, frightened: 1 }),
      // Half as startled, the body goes half as far.
      gives(`reaction-flinch-slight-${label}`, { way: away, lean: 6, shift: 0.03, seconds: FRIGHT, frightened: 0.5 }),
      staggers(`reaction-stagger-${label}`, away, [["right", 0.28], ["left", 0.5], ["right", 0.5]]),
      staggers(`reaction-shoved-${label}`, away, [["right", 0.35], ["left", 0.35]]),
      // The trunk follows the hand that has it.
      gives(`reaction-grabbed-${label}`, { way: { x: -away.x, y: 0, z: -away.z }, lean: 14, shift: 0.06, seconds: PULLED }),
    ]),
    ...SIDES.flatMap((side) => [
      turnsHead(`reaction-give-head-toward-${side}`, side), turnsHead(`reaction-give-head-away-${side}`, OTHER[side]), turnsHead(`reaction-slapped-${side}`, OTHER[side], BREATH_FACES.pain),
    ]),
    gives("reaction-give-trunk-ahead", { way: AXES.ahead, lean: 14, shift: 0.06, seconds: PULLED }), gives("reaction-give-trunk-back", { way: AXES.back, lean: 14, shift: 0.06, seconds: PULLED }),
    knockedDown(), ducks(), dives(), regains(), pushed(), thrown(),
  ];
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
const OTHER = { left: "right", right: "left" } as const;

/** Where a threat comes from, and the way from it. The second one stands to the left. */
const THREATS: readonly (readonly [label: string, away: IAutoMovieVector3])[] = [["ahead", AXES.back], ["side", AXES.right]];

/** How a trunk goes along one way and comes back, over feet that stay. */
interface IGives {
  readonly way: IAutoMovieVector3;

  /** Degrees by which the trunk leans that way, and legs by which the hips go. */
  readonly lean: number;
  readonly shift: number;
  readonly seconds: readonly [rise: number, hold: number, recover: number];

  /** Share of a full fright, which bows the neck and brings both fists before the cheeks. */
  readonly frightened?: number;
}
const FRIGHT: IGives["seconds"] = [0.2, 0.1, 0.4];
const PULLED: IGives["seconds"] = [0.25, 0.2, 0.35];

function gives(name: string, { way, lean, shift, seconds: [rise, hold, recover], frightened }: IGives): IStagedCase {
  const given = { hips: limbs.legs({ x: shift * way.x, z: shift * way.z }), chest: null, arms: LOOSE, ...(frightened === undefined ? {} : COVERED) } as const;
  const leant: playRows.IShown = {
    // A positive abduction bends to the right.
    ...Object.fromEntries(["spine", "chest"].flatMap((link) => [[`${link}.flexion`, (lean / 2) * way.z], [`${link}.abduction`, (-lean / 2) * way.x]])),
    ...(frightened === undefined ? {} : { "neck.flexion": 8 * frightened, ...Object.fromEntries(Object.entries(SHOCKED).map(([channel, weight]) => [channel, weight * frightened])) }),
  };
  return setCase(name, {
    positions: [{ ...given, name: "given", arrives: rise }, { ...given, name: "kept", arrives: hold }, { name: "home", arrives: recover, hips: {}, chest: null, arms: LOOSE }],
    contacts: STANDS, balanced: ALWAYS,
    also: [
      playRows("leans", setCase.BEGIN, [[0, still(leant)], [rise, leant], [hold, leant], [recover, still(leant)]]),
      seen.moved("hips", "set/still", "set/given", { least: limbs.leg(shift - NEAR), most: limbs.leg(shift + NEAR) }, way), tips(way, "set/given", lean),
      ...(frightened === undefined ? [] : [seen.bent("neck", "set/given", 8 * frightened - 3, 8 * frightened + 3), ...SIDES.map((side) => seen.apart(`${side}Palm`, `${side}Cheek`, "set/given", { most: FIST + NEAR }))]),
      ...["hips", "neck", "leftPalm", "rightPalm"].map((part) => seen.moved(part, "set/still", "set/home", { most: 0.03 })),
    ],
  });
}

/** The upright of the chest goes over along a way by some degrees. */
function tips(way: IAutoMovieVector3, when: string, lean: number): IAutoMovieStagingStatement {
  return promised(`the chest leans at ${when.split("/").at(-1)}`, here(), at(when), { type: "angle", a: { type: "world" }, axisA: way, b: onPart("a", "chest"), axisB: AXES.up }, { least: 90 - lean - 4, most: 90 - lean + 4 });
}

/** The face goes to one side, and the crown with it, over a trunk that stays. */
function turnsHead(name: string, side: AutoMovieHumanSide, face: playRows.IShown = {}): IStagedCase {
  const [rise, hold, recover] = [0.12, 0.2, 0.5] as const;
  const sign: number = tumbleWay.out(side);
  const turned: playRows.IShown = { ...face, "neck.twist": 10 * sign, "head.twist": 14 * sign, "head.abduction": -10 * sign };
  return standingCase(name, setCase.BEGIN + rise + hold + recover + 0.3, () => [
    playRows("turns", setCase.BEGIN, [[0, still(turned)], [rise, turned], [hold, turned], [recover, still(turned)]]),
    seen.turned("head", { type: "world" }, "turns/key0", { least: -3, most: 3 }), seen.turned("head", { type: "world" }, "turns/key1", { least: 24 * sign - 5, most: 24 * sign + 5 }), seen.turned("head", { type: "world" }, "turns/key3", { least: -3, most: 3 }),
    seen.moved("crown", "turns/key0", "turns/key1", { least: 0.01 }, side === "left" ? AXES.left : AXES.right), seen.moved("hips", "turns/key0", "turns/key1", { most: 0.02 }),
  ]);
}

/** A foot, and how many legs from where it stood it comes down along the way. */
type IFall = readonly [side: AutoMovieHumanSide, legs: number];

/** A push tips the body over its feet, which step after it until they have it again. */
function staggers(name: string, away: IAutoMovieVector3, falls: readonly IFall[]): IStagedCase {
  const [tipping, swing, settles] = [0.18, 0.13, 0.6] as const;
  const along = (far: number) => ({ x: away.x * far, z: away.z * far });
  const legs = (far: number, y: number = 0): sized.IShift => limbs.legs({ ...along(far), y });
  /** Legs along the way of a foot after so many steps. */
  const stands = (side: AutoMovieHumanSide, steps: number): number => falls.slice(0, steps).filter(([foot]) => foot === side).at(-1)?.[1] ?? 0;
  const between = (steps: number): number => (stands("left", steps) + stands("right", steps)) / 2;
  const leaving = (index: number): string => (index === 0 ? "tipped" : `caught${index - 1}`);
  const arms = [20, 25] as const;
  const [, ends] = falls.at(-1)!;
  return setCase(name, {
    positions: [
      { name: "tipped", arrives: tipping, hips: legs(0.07, -0.02), chest: legs(0.1), arms },
      ...falls.flatMap(([side, to], index): readonly setCase.IPosition[] => [
        { name: `lifts${index}`, arrives: swing, hips: legs(between(index) + 0.13, -0.03), arms, feet: [footRaised(side, legs((stands(side, index) + to) / 2, 0.05))] },
        { name: `caught${index}`, arrives: swing, hips: legs(between(index + 1) + 0.04, -0.05), arms },
      ]),
      { name: "stands", arrives: settles, hips: legs(ends), arms: LOOSE },
    ],
    contacts: SIDES.flatMap((side): readonly IContact[] => {
      const own: readonly number[] = falls.flatMap(([foot], index) => (foot === side ? [index] : []));
      const leaves = (order: number): string | null => (own[order] === undefined ? null : leaving(own[order]));
      return [
        ...["Heel", "ToePads"].map((part) => footing(`${side}${part}`, {}, { from: "begin", to: leaves(0), sets: null })),
        ...own.map((index, order) => stanceWay.placed(side, along(falls[index]![1]), { from: `caught${index}`, to: leaves(order + 1), sets: null }, limbs.legOf("a"))),
      ];
    }),
    balanced: [{ bodies: ["a"], from: "begin", to: "still" }, { bodies: ["a"], from: "stands", to: null }],
    also: [
      jolts(away, 60), seen.moved("hips", "set/still", "set/tipped", { least: 0.02 }, away),
      ...["hips", "neck"].map((part) => seen.moved(part, "set/still", "set/stands", { least: limbs.leg(ends - 0.08), most: limbs.leg(ends + 0.08) }, away)),
      ...SIDES.map((side) => seen.past(`${side}Sole`, onPart("ground", "top"), seen.UP, "set/stands", { most: 0.01 })),
    ],
  });
}

/** A momentum of some newton seconds arrives at the breastbone after the first stand. */
function jolts(way: IAutoMovieVector3, momentum: number): IAutoMovieStagingGroup {
  return AutoMovieMotionForce.jolt({
    id: "jolt", location: here(), from: at("set/still"), at: onPart("a", "sternum"), in: { type: "world" }, impulse: { x: momentum * way.x, y: momentum * way.y, z: momentum * way.z },
  });
}

/** A blow from ahead: onto the seat behind the feet, and then onto the back. */
function knockedDown(): IStagedCase {
  const lying = floorWay.lying();
  return setCase("reaction-knockdown", {
    positions: [
      { ...floorWay.sitting(), name: "seated", arrives: 0.45 }, { name: "rolls", arrives: 0.2, hips: lying.hips, chest: limbs.legs({ z: -0.79 }), arms: [30, 5], feet: [floorWay.chestUp(0.29)] },
      { ...lying, name: "lies", arrives: 0.2 }, { ...lying, name: "kept", arrives: 0.6 },
    ],
    contacts: [
      ...STANDS, floorWay.lain("seat", { from: "seated", to: null, sets: "still" }), floorWay.lain("lowerBack", { from: "rolls", to: null, sets: "seated" }),
      ...["upperBack", "headBack"].map((part) => floorWay.lain(part, { from: "lies", to: null, sets: "rolls" })),
    ],
    balanced: [{ bodies: ["a"], from: "begin", to: "still" }],
    also: [
      jolts(AXES.back, 30), seen.past("neck", "hips", seen.UP, "set/seated", { least: 0.25 }), ...SIDES.map((side) => seen.past(`${side}Heel`, "hips", seen.AHEAD, "set/seated", { least: 0.1 })),
      // The head lies behind the seat, and the face looks up.
      seen.past("head", "hips", AXES.back, "set/kept", { least: 0.4 }), seen.past("noseBridge", "headBack", seen.UP, "set/kept", { least: 0.1 }),
    ],
  });
}

/** The hips go down with the head, both palms bear on the thighs, and the body stands again. */
function ducks(): IStagedCase {
  const [descend, hold, ascend] = [0.3, 0.4, 0.35] as const;
  /** Legs down, and degrees ahead. */
  const [depth, pitch] = [0.38, 18] as const;
  const low = { hips: limbs.legs({ y: -depth, z: -0.18 }), chest: null, arms: LOOSE, ...idleCase.ON_THIGHS } as const;
  const bowed: playRows.IShown = { "spine.flexion": pitch / 2, "chest.flexion": pitch / 2 };
  return setCase("reaction-duck", {
    positions: [{ ...low, name: "lowest", arrives: descend }, { ...low, name: "kept", arrives: hold }, { name: "home", arrives: ascend, hips: {}, chest: null, arms: LOOSE }],
    contacts: STANDS, balanced: ALWAYS,
    also: [
      playRows("bows", setCase.BEGIN, [[0, still(bowed)], [descend, bowed], [hold, bowed], [ascend, still(bowed)]]),
      seen.moved("hips", "set/still", "set/lowest", { least: limbs.leg(-depth - NEAR), most: limbs.leg(-depth + NEAR) }, seen.UP), seen.moved("head", "set/still", "set/lowest", { most: limbs.leg(-depth) }, seen.UP),
      tips(AXES.ahead, "set/lowest", pitch), ...SIDES.map((side) => seen.apart(`${side}Palm`, `${side}ThighFront`, ["set/lowest", "set/kept"], { most: 0.03 })),
      ...["hips", "neck", "leftPalm", "rightPalm"].map((part) => seen.moved(part, "set/still", "set/home", { most: 0.03 })),
    ],
  });
}

/** Onto both knees, onto both palms, and flat on the front, over toes that stay. */
function dives(): IStagedCase {
  const { feet } = floorWay.flat();
  const flat = { hips: limbs.legs({ y: -0.89, z: 0.94 }), chest: limbs.legs({ z: 1.27 }), arms: LOOSE, hands: FREE, feet } as const;
  const down = ["kneels", "braced"] as const;
  return setCase("reaction-dive-for-cover", {
    positions: [
      { name: "kneels", arrives: 0.4, hips: limbs.legs({ y: -0.49, z: 0.5 }), chest: limbs.legs({ z: 0.66 }), arms: [60, 10] }, { name: "braced", arrives: 0.2, hips: limbs.legs({ y: -0.53, z: 0.64 }), chest: limbs.legs({ z: 0.94 }), arms: LOOSE, hands: FREE },
      { ...flat, name: "prone", arrives: 0.2 }, { ...flat, name: "kept", arrives: 0.6 },
    ],
    contacts: [
      ...SIDES.flatMap((side) => [
        footing(`${side}Heel`, {}, { from: "begin", to: "still", sets: null }), floorWay.tucked(side, 0, { from: "begin", to: null, sets: null }), floorWay.knee(side, 0.51, { from: down[0], to: down[1], sets: "still" }),
        floorWay.palm(side, { x: limbs.leg(0.24), z: limbs.leg(1.15) }, { from: down[1], to: null, sets: down[0] }),
      ]),
      ...["abdomen", "sternum"].map((part) => floorWay.lain(part, { from: "prone", to: null, sets: down[1] })),
    ],
    balanced: [{ bodies: ["a"], from: "begin", to: "still" }],
    also: [
      ...SIDES.map((side) => seen.past(`${side}Palm`, onPart("ground", "top"), seen.UP, "set/kneels", { least: 0.05 })), seen.past("sternum", onPart("ground", "top"), seen.UP, "set/braced", { least: 0.1 }),
      seen.past("head", "hips", seen.AHEAD, ["set/prone", "set/kept"], { least: 0.4 }), seen.past("headBack", "noseBridge", seen.UP, "set/kept", { least: 0 }),
    ],
  });
}

/** A blow from ahead drives the hips back over feet that stay, and the body comes back over them. */
function regains(): IStagedCase {
  return setCase("reaction-balance-recovery", {
    positions: [{ name: "gives", arrives: 0.35, hips: limbs.legs({ y: -0.02, z: -0.07 }), chest: limbs.legs({ z: 0.02 }), arms: [40, 10] }, { name: "home", arrives: 1.15, hips: {}, arms: LOOSE }],
    contacts: STANDS, balanced: ALWAYS,
    also: [jolts(AXES.back, 30), seen.moved("hips", STAGE_START.id, "set/still", { most: 0.02 }), seen.moved("hips", "set/still", "set/gives", { most: -0.02 }, seen.AHEAD), ...overFeet("set/home")],
  });
}

/** A push from behind. Nothing says how the body gives way, only that it stands in the end. */
function pushed(): IStagedCase {
  return setCase("reaction-perturbed", {
    positions: [{ name: "home", arrives: 1.5, hips: {}, arms: LOOSE }], contacts: STANDS, balanced: ALWAYS,
    also: [
      jolts(AXES.ahead, 20),
      promised("the neck goes with the push", here(), at("set/still", 0.25), { type: "distance", from: held(onPart("a", "neck"), at("set/still")), to: onPart("a", "neck"), along: AXES.ahead }, { least: 0.01 }),
      ...overFeet("set/home"),
    ],
  });
}

/** The hips lie between the heels and the toes. */
function overFeet(when: string): readonly IAutoMovieStagingStatement[] {
  return SIDES.flatMap((side) => [seen.past("hips", `${side}Heel`, seen.AHEAD, when, { least: 0 }), seen.past(`${side}ToePads`, "hips", seen.AHEAD, when, { least: 0 })]);
}

/** A person who is drawn against the back of somebody bent goes over it, once round, onto the own back. */
function thrown(): IStagedCase {
  const [loads, over, falls, strikes, rests] = [0.3, 0.35, 0.25, 0.2, 0.5] as const;
  /** The hips some metres ahead of where they stood, and some legs up. A height that is not stated follows from what they lie on. */
  const hipsAt = (z: number, y?: number): IAutoMovieMotionPlacing => ({ frame: onPart("a"), in: held(onPart("a"), STAGE_START), place: { x: 0, z, ...(y === undefined ? {} : { y: limbs.leg(y) }) }, spread: { distance: 0.08, angle: 25 } });
  const [hips, chest] = [onPart("b"), onPart("b", "chest")];
  const lain = (part: string): IContact => ({ a: onPart("ground", "top"), b: onPart("a", part), hold: tilted(50), from: "struck", to: null, sets: "falls" });
  return companyCase("reaction-thrown", {
    seconds: setCase.BEGIN + loads + over + falls + strikes + rests + 0.8,
    // The back of the thrower is before the one who is thrown.
    persons: [{ id: "a", moves: true }, { id: "b", at: { x: 0, y: 0, z: 0.35 }, moves: true }],
    does: () => [
      AutoMovieMotionPassage.course({
        id: "set", location: here(), from: STAGE_START,
        beats: [
          beat("still", setCase.BEGIN), beat("loaded", loads, { root: hipsAt(0.02, 0.04), turns: tumbleWay.tips("still", "x", 40), sets: "still" }), beat("over", over, { root: hipsAt(0.4, 0.2), turns: tumbleWay.tips("loaded", "x", 130) }),
          beat("falls", falls, { root: hipsAt(0.95, -0.2), turns: tumbleWay.tips("over", "x", 210) }), beat("struck", strikes, { root: hipsAt(1.4), turns: tumbleWay.tips("falls", "x", 270) }), beat("lies", rests, { root: hipsAt(1.4) }),
        ],
        contacts: [
          ...SIDES.flatMap((side) => ["Heel", "ToePads"].map((part) => footing(`${side}${part}`, {}, { from: "begin", to: part === "Heel" ? "still" : "loaded", sets: null }))),
          { a: onPart("b", "lowerBack"), b: onPart("a", "abdomen"), hold: { x: OPEN, y: { type: "held", value: 0 }, z: OPEN, turnX: OPEN, turnY: OPEN, turnZ: OPEN }, from: "loaded", to: "over", sets: "still" },
          ...["seat", "lowerBack", "upperBack"].map(lain),
        ],
        balanced: [{ bodies: ["a"], from: "begin", to: "still" }],
      }),
      jolts(AXES.ahead, 150), standsStill("b", here()),
      AutoMovieMotionReach.through({
        id: "bends", location: here(), from: STAGE_START,
        targets: [
          { end: chest, target: shifted(held(chest, STAGE_START), limbs.legs({ y: -0.26, z: 0.18 }, "b")), arrives: at("set/loaded"), stance: UNSTATED },
          { end: chest, target: shifted(held(chest, STAGE_START), limbs.legs({ y: -0.31, z: 0.22 }, "b")), arrives: at("set/over"), stance: UNSTATED }, { end: chest, target: held(chest, STAGE_START), arrives: at("set/lies"), stance: UNSTATED },
        ],
      }),
      seen.past("leftSole", onPart("ground", "top"), seen.UP, "set/over", { least: 0.5 }), seen.past("hips", hips, seen.AHEAD, "set/lies", { least: 0.3 }),
      seen.past("noseBridge", "headBack", seen.UP, "set/lies", { least: 0.05 }), promised("the thrower stands", here(), at("set/lies"), { type: "distance", from: held(hips, STAGE_START), to: hips }, { most: 0.1 }),
    ],
  });
}

const LOOSE = [0, 5] as const;
const FREE = { left: {}, right: {} } as const;

/** Metres or legs within which a part is where it is sent. */
const NEAR: number = 0.02;

/** Metres from the palm to the outside of a closed fist. */
const FIST: number = 0.045;

/** Both fists before the cheeks. */
const COVERED: Pick<setCase.IPosition, "hands" | "meets"> = {
  hands: onSides({ fingers: FINGERS.fist }), meets: SIDES.map((side) => [`${side}Palm`, facing(shifted(onPart("a", `${side}Cheek`), { y: FIST })), tilted(60)] as const),
};

/** Both feet stay where they stood. */
const STANDS: readonly IContact[] = stanceWay.into({ pose: { hips: {}, arms: LOOSE } }).on(null);
const ALWAYS: setCase.ISet["balanced"] = [{ bodies: ["a"], from: "begin", to: null }];
