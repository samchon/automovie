import type { AutoMovieHumanSide, IAutoMovieStagingStatement } from "@automovie/interface";

import { held } from "../../../internal/statement/held";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import { bodySeen as seen } from "./bodySeen";
import { footRaised } from "./footRaised";
import type { handAt } from "./handAt";
import type { handCase } from "./handCase";
import { limbs } from "./limbs";
import { setCase } from "./setCase";
import { stanceWay } from "./stanceWay";

type IPosition = setCase.IPosition;
type IPose = Omit<IPosition, "name" | "arrives">;
type IHands = NonNullable<IPosition["hands"]>;

/**
 * Forms of karate, tai chi, wing chun, taekwondo, muay thai, capoeira and sumo: a stance is taken,
 * and hands, hips and feet work in it. The act is `set`, whose moments are the names of the
 * positions, and `stance` is the first one in which both feet stand.
 *
 * Metres are chosen for the average man, whose thigh is 0.43 m long and whose palm reaches 0.58 m
 * from the shoulder.
 */
export function martialArtCases(): readonly IStagedCase[] {
  return [
    form("martial-horse-stance", { stance: HORSE, positions: [{ ...HORSE.pose, name: "kept", arrives: 0.8 }], also: [...wide(0.86), ...SIDES.flatMap((side) => chambered(side, "set/kept"))] }),
    chokuZuki("martial-choku-zuki", "right", [0.25, 0.2]), chokuZuki("martial-choku-zuki-right-lead", "left", [0.25, 0.2]), chokuZuki("martial-choku-zuki-staged", "right", [0.28, 0.15]),
    taiChiPush(), frontStance(), wingChun(), karateTransfer(), taiChiTransfer(), taekwondo(), muayThai(), ...SIDES.map(ginga), ...SIDES.map(shiko), linked(),
  ];
}

interface IForm {
  /** The feet are counted in legs. */
  readonly stance: stanceWay.IStance;

  /** What follows the stance. */
  readonly positions: readonly IPosition[];
  readonly also: readonly IAutoMovieStagingStatement[];

  /** A foot that leaves the ground at a position, sets out at a second one and is down again at a third one. */
  readonly lifts?: readonly [side: AutoMovieHumanSide, leaves: string, sets: string, lands: string];
}

/** The stance, and what is done in it. Both feet stay to the end unless one is lifted. */
function form(name: string, { stance, positions, also, lifts }: IForm): IStagedCase {
  const way: stanceWay.IWay = stanceWay.into({ ...stance, by: LEG });
  return setCase(name, {
    positions: [...way.positions, ...positions],
    contacts: [
      ...way.contacts,
      ...(lifts === undefined ? way.on(null) : [
        ...way.on(null, SIDES.filter((side) => side !== lifts[0])), ...way.on(lifts[1], [lifts[0]]), stanceWay.placed(lifts[0], stance[lifts[0]] ?? {}, { from: lifts[3], to: null, sets: lifts[2] }, LEG),
      ]),
    ],
    balanced: [...way.balanced, { bodies: ["a"], from: "stance", to: null }], also,
  });
}

/** Four straight punches in turn, while the other fist goes back to the ribs. */
function chokuZuki(name: string, first: AutoMovieHumanSide, [extends_, pause]: readonly [punch: number, pause: number]): IStagedCase {
  const punches = [1, 2, 3, 4].map((n) => ({ n, side: n % 2 === 1 ? first : opposite(first) }));
  return form(name, {
    stance: HORSE,
    positions: punches.flatMap(({ n, side }): readonly IPosition[] => {
      const out: IPose = { ...HORSE.pose, hands: punched(side) };
      return [{ ...out, name: `stroke${n}`, arrives: extends_ }, { ...out, name: `draw${n}`, arrives: pause }];
    }),
    also: [...wide(0.86), ...punches.flatMap(({ n, side }) => [...extended(side, `set/stroke${n}`), ...chambered(opposite(side), `set/stroke${n}`), seen.past(`${side}Palm`, `${opposite(side)}Palm`, seen.AHEAD, `set/stroke${n}`, { least: limbs.arm(0.604) })])],
  });
}

/** The weight goes slowly over the foot ahead while both palms push, and comes back. */
function taiChiPush(): IStagedCase {
  const [near, far] = [palms({ ...limbs.reach(0.241, 0.086, 0.466) }), palms({ ...limbs.reach(0.224, 0.293, 0.845) })];
  const pose: IPose = { ...BACK, hands: near };
  return form("martial-tai-chi-push", {
    stance: { left: { x: 0.032, z: 0.667 }, right: { turn: -40 }, first: "right", pose }, positions: [{ ...FORE, hands: far, name: "stroke", arrives: 2 }, { ...pose, name: "relax", arrives: 2 }],
    also: [
      ...ahead("left", 0.667), ...shifts(), ...SIDES.flatMap((side) => [seen.past(`${side}Palm`, `${side}UpperArm`, seen.AHEAD, "set/stroke", { least: limbs.arm(0.69) }), seen.past(`${side}Palm`, `${side}UpperArm`, seen.AHEAD, "set/relax", { most: limbs.arm(0.603) })]),
    ],
  });
}

/** Weight on the bent leg ahead, and the leg behind is straight. */
function frontStance(): IStagedCase {
  return form("martial-front-stance", {
    stance: LONG, positions: [{ ...LONG.pose, name: "kept", arrives: 0.8 }],
    also: [...ahead("left", 0.72), seen.bent("leftLowerLeg", "set/kept", 50, 80), seen.bent("rightLowerLeg", "set/kept", -5, 22), ...SIDES.flatMap((side) => chambered(side, "set/kept"))],
  });
}

/** A short stand with both hands on the middle line, one before the other. */
function wingChun(): IStagedCase {
  const on = (out: number, up: number, forward: number): handCase.IHand => ({ fingers: FINGERS.flat, at: { out, up, ahead: forward, fingers: { x: 0, y: 0.5, z: 0.86 }, palm: { x: -1, y: 0, z: 0 } } });
  const pose: IPose = { hips: limbs.legs({ y: -0.075, z: 0.14 }), arms: LOOSE, hands: { left: on(0.02, 0.2, 0.43), right: on(0.03, 0.12, 0.25) } };
  return form("martial-wing-chun-stance", {
    stance: { left: { z: 0.28 }, pose }, positions: [{ ...pose, name: "kept", arrives: 0.8 }],
    also: [...ahead("left", 0.28), ...SIDES.map((side) => seen.bent(`${side}LowerLeg`, "set/kept", 15, 55)), seen.past("leftPalm", "rightPalm", seen.AHEAD, "set/kept", { least: limbs.arm(0.207) })],
  });
}

/** Out of a low guard the weight goes back over the leg behind, and comes ahead again with a punch. */
function karateTransfer(): IStagedCase {
  const pose: IPose = { ...LONG.pose, hands: { left: fist({ ...limbs.reach(0.207, -0.224, 0.724) }), right: CHAMBERED } };
  return form("martial-karate-transfer", {
    stance: { ...LONG, pose }, positions: [{ ...pose, hips: limbs.legs({ y: -0.172, z: 0.194 }), name: "stroke", arrives: 0.6 }, { ...pose, hands: punched("right"), name: "relax", arrives: 0.5 }],
    also: [
      ...ahead("left", 0.72), seen.bent("leftLowerLeg", "set/stance", 50, 80), seen.bent("leftLowerLeg", "set/stroke", -5, 30), seen.bent("rightLowerLeg", "set/stroke", 50, 85), seen.bent("rightLowerLeg", "set/relax", -5, 22),
      seen.past("leftUpperArm", "leftPalm", seen.UP, "set/stance", { least: limbs.arm(0.432) }), ...extended("right", "set/relax"), ...chambered("left", "set/relax"),
    ],
  });
}

/** Both palms float up as the weight goes ahead, and sink as it comes back. */
function taiChiTransfer(): IStagedCase {
  const at = (up: number, forward: number): IHands => {
    const hand: handCase.IHand = { fingers: FINGERS.eased, at: { out: 0.18, up, ahead: forward, fingers: { x: 0, y: 0.1, z: 1 }, palm: { x: 0, y: -1, z: 0 } } };
    return { left: hand, right: hand };
  };
  const pose: IPose = { ...BACK, hands: at(-0.12, 0.36) };
  return form("martial-tai-chi-transfer", {
    stance: { left: { x: 0.032, z: 0.667 }, right: { turn: -40 }, first: "right", pose }, positions: [{ ...FORE, hands: at(0.14, 0.42), name: "stroke", arrives: 2 }, { ...pose, name: "relax", arrives: 2 }],
    also: [...ahead("left", 0.667), ...shifts(), ...SIDES.flatMap((side) => [seen.moved(`${side}Palm`, "set/stance", "set/stroke", { least: limbs.arm(0.173) }, seen.UP), seen.moved(`${side}Palm`, "set/stroke", "set/relax", { most: limbs.arm(-0.173) }, seen.UP)])],
  });
}

/** From facing ahead the trunk turns side on, and the left fist comes low before the right one. */
function taekwondo(): IStagedCase {
  const pose: IPose = { hips: limbs.legs({ y: -0.065, z: 0.215 }), arms: LOOSE, hands: { left: fist({ ...limbs.reach(0.259, 0.086, 0.517) }), right: fist({ ...limbs.reach(0.259, 0.086, 0.517) }) } };
  const guard: IPose = { ...pose, hands: { left: fist({ ...limbs.reach(0.086, -0.103, 0.724) }), right: fist({ ...limbs.reach(0.138, 0.034, 0.414) }) }, feet: [chestTurned(-35)] };
  return form("martial-taekwondo-reset", {
    stance: { left: { z: 0.462 }, right: { turn: -45 }, first: "right", pose }, positions: [{ ...guard, hips: limbs.legs({ y: -0.118, z: 0.215 }), name: "stroke", arrives: 0.35 }, { ...guard, name: "relax", arrives: 0.4 }],
    also: [
      ...ahead("left", 0.462), seen.moved("hips", "set/stroke", "set/relax", { least: limbs.leg(0.011) }, seen.UP), seen.past("leftUpperArm", "rightUpperArm", seen.AHEAD, "set/stroke", { least: limbs.leg(0.162) }),
      ...["set/stroke", "set/relax"].flatMap((when) => [seen.past("leftUpperArm", "leftPalm", seen.UP, when, { least: limbs.arm(0.259) }), seen.past("leftPalm", "rightPalm", seen.AHEAD, when, { least: limbs.arm(0.087) })]),
    ],
  });
}

/** Both fists stay before the brows while the weight rocks back and ahead. */
function muayThai(): IStagedCase {
  const pose: IPose = { hips: limbs.legs({ y: -0.054, z: 0.194 }), arms: LOOSE, hands: { left: fist({ ...limbs.reach(0.172, 0.517, 0.621) }, STEEP), right: fist({ ...limbs.reach(0.172, 0.483, 0.414) }, STEEP) } };
  return form("martial-muay-thai-reset", {
    stance: { left: { z: 0.366 }, right: { turn: -30 }, first: "right", pose }, positions: [{ ...pose, hips: limbs.legs({ y: -0.054, z: 0.097 }), name: "stroke", arrives: 0.35 }, { ...pose, name: "relax", arrives: 0.35 }],
    also: [
      ...ahead("left", 0.366), seen.moved("hips", "set/stance", "set/stroke", { most: limbs.leg(-0.054) }, seen.AHEAD), seen.moved("hips", "set/stroke", "set/relax", { least: limbs.leg(0.054) }, seen.AHEAD),
      ...SIDES.map((side) => seen.past(`${side}Palm`, `${side}UpperArm`, seen.UP, ["set/stance", "set/relax"], { least: limbs.arm(0.069) })), seen.past("leftPalm", "rightPalm", seen.AHEAD, "set/relax", { least: 0 }),
    ],
  });
}

/** One foot swings back, the hand of its side guards the face, and the body sinks and rises between the feet. */
function ginga(lead: AutoMovieHumanSide): IStagedCase {
  const front: AutoMovieHumanSide = opposite(lead);
  const pose: IPose = {
    hips: limbs.legs({ y: -0.215, z: -0.258 }), chest: limbs.legs({ z: -0.129 }), arms: LOOSE,
    hands: { [lead]: { fingers: FINGERS.flat, at: { ...limbs.reach(-0.069, 0.517, 0.552), fingers: { x: -0.4, y: 0.9, z: 0 }, palm: { x: 0, y: 0, z: 1 } } }, [front]: { fingers: FINGERS.eased, at: { ...limbs.reach(0.655, -0.241, -0.345), fingers: { x: 0.3, y: -0.8, z: -0.5 }, palm: { x: 0, y: 0, z: -1 } } } },
  };
  return form(`martial-ginga-${lead}`, {
    stance: { [lead]: { x: 0.08 * outward(lead), z: -0.6 }, first: lead, pose }, positions: [{ ...pose, hips: limbs.legs({ y: -0.29, z: -0.28 }), name: "stroke", arrives: 0.45 }, { ...pose, name: "relax", arrives: 0.45 }],
    also: [
      ...ahead(front, 0.645), ...["set/stance", "set/stroke", "set/relax"].map((when) => seen.bent(`${front}LowerLeg`, when, 45, 120)), seen.moved("hips", "set/stance", "set/stroke", { most: limbs.leg(-0.022) }, seen.UP),
      seen.past(`${lead}Palm`, `${front}Palm`, seen.AHEAD, "set/stroke", { least: limbs.arm(0.207) }), seen.past(`${lead}Palm`, `${front}Palm`, seen.UP, "set/stroke", { least: limbs.arm(0.5) }), seen.past(`${lead}Palm`, `${lead}UpperArm`, seen.UP, "set/stroke", { least: 0 }),
    ],
  });
}

/** From a wide squat one leg goes up to the side over the other foot, comes down, and the hips sink deep. */
function shiko(lead: AutoMovieHumanSide): IStagedCase {
  const wider = 0.441;
  const other: AutoMovieHumanSide = opposite(lead);
  const over: number = outward(other) * (wider + 0.075);
  const pose: IPose = { hips: limbs.legs({ y: -0.323, z: -0.086 }), chest: limbs.legs({ z: 0.065 }), arms: LOOSE, hands: onThighs() };
  return form(`martial-shiko-${lead}`, {
    stance: { left: { x: wider }, right: { x: -wider }, pose }, lifts: [lead, "shifts", "raised", "plants"],
    positions: [
      { ...pose, hips: limbs.legs({ x: over, y: -0.108 }), chest: limbs.legs({ x: over + 0.054 * outward(other), z: 0.054 }), name: "shifts", arrives: 0.6 },
      { ...pose, hips: limbs.legs({ x: over, y: -0.032 }), chest: limbs.legs({ x: over + 0.215 * outward(other), z: 0.032 }), feet: [footRaised(lead, limbs.legs({ x: over + 0.753 * outward(lead), y: 0.452 }))], name: "raised", arrives: 0.7 },
      { ...pose, hips: limbs.legs({ y: -0.29, z: -0.065 }), name: "plants", arrives: 0.5 }, { ...pose, hips: limbs.legs({ y: -0.452, z: -0.129 }), chest: limbs.legs({ z: 0.108 }), name: "stroke", arrives: 0.35 }, { ...pose, name: "relax", arrives: 0.5 },
    ],
    also: [
      seen.past(`${lead}Sole`, `${other}Sole`, seen.UP, "set/raised", { least: limbs.leg(0.323) }), seen.leans(`${lead}UpperLeg`, `${lead}LowerLeg`, { x: 0, y: -1, z: 0 }, "set/raised", { least: 50 }), seen.apart("leftSole", "rightSole", "set/stroke", { least: limbs.leg(1.022), most: limbs.leg(1.129) }),
      ...SIDES.map((side) => seen.bent(`${side}LowerLeg`, "set/stroke", 80, 125)), seen.moved("hips", "set/stance", "set/stroke", { most: limbs.leg(-0.033) }, seen.UP), seen.moved("hips", "set/stroke", "set/relax", { least: limbs.leg(0.033) }, seen.UP),
    ],
  });
}

/** The author states each position: a wide stand, down over 0.6 s with flat hands, and up again. */
function linked(): IStagedCase {
  const pose: IPose = { ...HORSE.pose, hands: onThighs() };
  return form("martial-linked-staged", {
    stance: { ...HORSE, pose }, positions: [{ ...pose, hips: limbs.legs({ x: 0.333, y: -0.344, z: -0.054 }), name: "stroke", arrives: 0.6 }, { ...pose, name: "relax", arrives: 0.6 }],
    also: [...wide(0.86, "stroke"), seen.bent("leftLowerLeg", "set/stroke", 70, 110)],
  });
}

/** One foot is as far ahead of the other one as stated, from the stance to the end. */
function ahead(front: AutoMovieHumanSide, legs: number): readonly IAutoMovieStagingStatement[] {
  return [seen.past(`${front}Sole`, `${opposite(front)}Sole`, seen.AHEAD, "set/stance", { least: limbs.leg(legs - 0.043), most: limbs.leg(legs + 0.043) })];
}

function wide(legs: number, when: string = "stance"): readonly IAutoMovieStagingStatement[] {
  return [seen.apart("leftSole", "rightSole", `set/${when}`, { least: limbs.leg(legs - 0.032), most: limbs.leg(legs + 0.032) }), ...SIDES.map((side) => seen.bent(`${side}LowerLeg`, `set/${when}`, 15, 110))];
}

/** The hips go ahead and come back, and the knee of the leg that bears them bends. */
function shifts(): readonly IAutoMovieStagingStatement[] {
  return [
    seen.moved("hips", "set/stance", "set/stroke", { least: limbs.leg(0.054) }, seen.AHEAD), seen.moved("hips", "set/stroke", "set/relax", { most: limbs.leg(-0.054) }, seen.AHEAD),
    seen.bent("leftLowerLeg", "set/stroke", 38, 85), seen.bent("rightLowerLeg", "set/relax", 38, 85),
  ];
}

function chambered(side: AutoMovieHumanSide, when: string): readonly IAutoMovieStagingStatement[] {
  return [seen.past(`${side}UpperArm`, `${side}Palm`, seen.UP, when, { least: 0 }), seen.bent(`${side}LowerArm`, when, 70, 148)];
}

function extended(side: AutoMovieHumanSide, when: string): readonly IAutoMovieStagingStatement[] {
  return [seen.past(`${side}Palm`, `${side}UpperArm`, seen.AHEAD, when, { least: limbs.arm(0.794) })];
}

/** One fist straight out before the chest and the other one at the ribs. */
function punched(side: AutoMovieHumanSide): IHands {
  return { [side]: fist({ ...limbs.reach(0.103, 0.293, 0.931) }, { fingers: { x: 0, y: 0, z: 1 }, palm: { x: 0, y: -1, z: 0 } }), [opposite(side)]: CHAMBERED };
}

/** A fist at a place of the chest, with the thumb up unless it is stated. */
function fist(place: Pick<handAt.IPlace, "out" | "up" | "ahead">, turn: Pick<handAt.IPlace, "fingers" | "palm"> = { fingers: { x: 0, y: 0, z: 1 }, palm: { x: -1, y: 0, z: 0 } }): handCase.IHand {
  return { fingers: FINGERS.fist, at: { ...place, ...turn } };
}

/** Both palms look ahead. */
function palms(place: Pick<handAt.IPlace, "out" | "up" | "ahead">): IHands {
  const hand: handCase.IHand = { fingers: FINGERS.eased, at: { ...place, fingers: { x: 0, y: 1, z: 0.2 }, palm: { x: 0, y: 0, z: 1 } } };
  return { left: hand, right: hand };
}

/** Both hands over the thighs of a wide squat. */
function onThighs(): IHands {
  const hand: handCase.IHand = { fingers: FINGERS.flat, at: { ...limbs.reach(0.517, -0.483, 0.379), fingers: { x: 0.2, y: -0.2, z: 1 }, palm: { x: 0, y: -1, z: 0 } } };
  return { left: hand, right: hand };
}

/** The chest turns to the left by degrees. */
function chestTurned(degrees: number): IAutoMovieMotionPlacing {
  return { frame: onPart("a", "chest"), in: held(onPart("a", "chest"), STAGE_START), place: {}, facing: degrees, spread: { distance: 0.04, angle: 8 } };
}

function opposite(side: AutoMovieHumanSide): AutoMovieHumanSide {
  return side === "left" ? "right" : "left";
}

function outward(side: AutoMovieHumanSide): number {
  return side === "left" ? 1 : -1;
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
const LOOSE = [0, 5] as const;
const STEEP: Pick<handAt.IPlace, "fingers" | "palm"> = { fingers: { x: 0, y: 1, z: 0.3 }, palm: { x: -1, y: 0, z: 0 } };

/** A fist at the ribs with the palm up. */
const CHAMBERED: handCase.IHand = fist({ ...limbs.reach(0.345, -0.155, 0) }, { fingers: { x: 0, y: 0, z: 1 }, palm: { x: 0, y: 1, z: 0 } });

/** Feet 0.8 m apart, both knees bent, and both fists at the ribs. */
const LEG = limbs.legOf("a");
const HORSE: stanceWay.IStance = { left: { x: 0.667 }, first: "left", pose: { hips: limbs.legs({ x: 0.333, y: -0.237 }), arms: LOOSE, hands: { left: CHAMBERED, right: CHAMBERED } } };

/** One foot 0.67 m ahead, and the weight over it. */
const LONG: stanceWay.IStance = { left: { z: 0.72 }, right: { turn: -30 }, first: "right", pose: { hips: limbs.legs({ y: -0.183, z: 0.516 }), arms: LOOSE, hands: { left: CHAMBERED, right: CHAMBERED } } };

/** The weight over the leg behind and over that ahead. */
const BACK: IPose = { hips: limbs.legs({ y: -0.172, z: 0.215 }), arms: LOOSE };
const FORE: IPose = { hips: limbs.legs({ y: -0.172, z: 0.462 }), arms: LOOSE };
