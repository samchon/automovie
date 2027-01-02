import type { AutoMovieBodySide, IAutoMovieStagingStatement } from "@automovie/interface";

import { held } from "../../../internal/statement/held";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { outOf } from "../../../internal/whole-body/outOf";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import { bodySeen } from "./bodySeen";
import { footRaised } from "./footRaised";
import { handAt } from "./handAt";
import type { handCase } from "./handCase";
import { limbs } from "./limbs";
import { setCase } from "./setCase";
import { stanceWay } from "./stanceWay";
import { HANGING } from "../../../internal/whole-body/HANGING";

type IPosition = setCase.IPosition;
type IHands = NonNullable<IPosition["hands"]>;

/**
 * Forms of karate, tai chi, wing chun, taekwondo, muay thai, capoeira and sumo: a stance is taken,
 * and hands, hips and feet work in it. The act is `set`, whose moments are the names of the
 * positions, and `stance` is the first one in which both feet stand.
 *
 * Lengths are chosen for a thigh of 0.43 m and a palm that reaches 0.58 m from the shoulder, and
 * grow with whoever acts.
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
  readonly lifts?: readonly [side: AutoMovieBodySide, leaves: string, sets: string, lands: string];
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
    balanced: [...(way.balanced ?? []), { bodies: ["a"], from: "stance", to: null }], also,
  });
}

/** Four straight punches in turn, while the other fist goes back to the ribs. */
function chokuZuki(name: string, first: AutoMovieBodySide, [extends_, pause]: readonly [punch: number, pause: number]): IStagedCase {
  const punches = [1, 2, 3, 4].map((n) => ({ n, side: n % 2 === 1 ? first : otherOf(first) }));
  return form(name, {
    stance: HORSE,
    positions: punches.flatMap(({ n, side }): readonly IPosition[] => {
      const out: setCase.IPose = { ...HORSE.pose, hands: punched(side) };
      return [{ ...out, name: `stroke${n}`, arrives: extends_ }, { ...out, name: `draw${n}`, arrives: pause }];
    }),
    also: [...wide(0.86), ...punches.flatMap(({ n, side }) => [...extended(side, `set/stroke${n}`), ...chambered(otherOf(side), `set/stroke${n}`), bodySeen.past(`${side}Palm`, `${otherOf(side)}Palm`, AXES.ahead, `set/stroke${n}`, { least: limbs.arm(0.604) })])],
  });
}

/** The weight goes slowly over the foot ahead while both palms push, and comes back. */
function taiChiPush(): IStagedCase {
  const [near, far] = [palms({ ...limbs.reach(0.241, 0.086, 0.466) }), palms({ ...limbs.reach(0.224, 0.293, 0.845) })];
  const pose: setCase.IPose = { ...BACK, hands: near };
  return form("martial-tai-chi-push", {
    stance: { left: { x: 0.032, z: 0.667 }, right: { turn: -40 }, first: "right", pose }, positions: [{ ...FORE, hands: far, name: "stroke", arrives: 2 }, { ...pose, name: "relax", arrives: 2 }],
    also: [
      ...ahead("left", 0.667), ...shifts(), ...SIDES.flatMap((side) => [bodySeen.past(`${side}Palm`, `${side}UpperArm`, AXES.ahead, "set/stroke", { least: limbs.arm(0.69) }), bodySeen.past(`${side}Palm`, `${side}UpperArm`, AXES.ahead, "set/relax", { most: limbs.arm(0.603) })]),
    ],
  });
}

/** Weight on the bent leg ahead, and the leg behind is straight. */
function frontStance(): IStagedCase {
  return form("martial-front-stance", {
    stance: LONG, positions: [{ ...LONG.pose, name: "kept", arrives: 0.8 }],
    also: [...ahead("left", 0.72), bodySeen.bent("leftLowerLeg", "set/kept", 50, 80), bodySeen.bent("rightLowerLeg", "set/kept", -5, 22), ...SIDES.flatMap((side) => chambered(side, "set/kept"))],
  });
}

/** A short stand with both hands on the middle line, one before the other. */
function wingChun(): IStagedCase {
  const on = (out: number, up: number, forward: number): handCase.IHand => ({ fingers: FINGERS.flat, at: { out, up, ahead: forward, fingers: { x: 0, y: 0.5, z: 0.86 }, palm: handAt.INWARD } });
  const pose: setCase.IPose = { hips: limbs.legs({ y: -0.075, z: 0.14 }), arms: HANGING, hands: { left: on(0.02, 0.2, 0.43), right: on(0.03, 0.12, 0.25) } };
  return form("martial-wing-chun-stance", {
    stance: { left: { z: 0.28 }, pose }, positions: [{ ...pose, name: "kept", arrives: 0.8 }],
    also: [...ahead("left", 0.28), ...SIDES.map((side) => bodySeen.bent(`${side}LowerLeg`, "set/kept", 15, 55)), bodySeen.past("leftPalm", "rightPalm", AXES.ahead, "set/kept", { least: limbs.arm(0.207) })],
  });
}

/** Out of a low guard the weight goes back over the leg behind, and comes ahead again with a punch. */
function karateTransfer(): IStagedCase {
  const pose: setCase.IPose = { ...LONG.pose, hands: { left: fist({ ...limbs.reach(0.207, -0.224, 0.724) }), right: CHAMBERED } };
  return form("martial-karate-transfer", {
    stance: { ...LONG, pose }, positions: [{ ...pose, hips: limbs.legs({ y: -0.172, z: 0.194 }), name: "stroke", arrives: 0.6 }, { ...pose, hands: punched("right"), name: "relax", arrives: 0.5 }],
    also: [
      ...ahead("left", 0.72), bodySeen.bent("leftLowerLeg", "set/stance", 50, 80), bodySeen.bent("leftLowerLeg", "set/stroke", -5, 30), bodySeen.bent("rightLowerLeg", "set/stroke", 50, 85), bodySeen.bent("rightLowerLeg", "set/relax", -5, 22),
      bodySeen.past("leftUpperArm", "leftPalm", AXES.up, "set/stance", { least: limbs.arm(0.432) }), ...extended("right", "set/relax"), ...chambered("left", "set/relax"),
    ],
  });
}

/** Both palms float up as the weight goes ahead, and sink as it comes back. */
function taiChiTransfer(): IStagedCase {
  const at = (up: number, forward: number): IHands => {
    const hand: handCase.IHand = { fingers: FINGERS.eased, at: { out: 0.18, up, ahead: forward, fingers: { x: 0, y: 0.1, z: 1 }, palm: AXES.down } };
    return { left: hand, right: hand };
  };
  const pose: setCase.IPose = { ...BACK, hands: at(-0.12, 0.36) };
  return form("martial-tai-chi-transfer", {
    stance: { left: { x: 0.032, z: 0.667 }, right: { turn: -40 }, first: "right", pose }, positions: [{ ...FORE, hands: at(0.14, 0.42), name: "stroke", arrives: 2 }, { ...pose, name: "relax", arrives: 2 }],
    also: [...ahead("left", 0.667), ...shifts(), ...SIDES.flatMap((side) => [bodySeen.moved(`${side}Palm`, "set/stance", "set/stroke", { least: limbs.arm(0.173) }, AXES.up), bodySeen.moved(`${side}Palm`, "set/stroke", "set/relax", { most: limbs.arm(-0.173) }, AXES.up)])],
  });
}

/** From facing ahead the trunk turns side on, and the left fist comes low before the right one. */
function taekwondo(): IStagedCase {
  const pose: setCase.IPose = { hips: limbs.legs({ y: -0.065, z: 0.215 }), arms: HANGING, hands: { left: fist({ ...limbs.reach(0.259, 0.086, 0.517) }), right: fist({ ...limbs.reach(0.259, 0.086, 0.517) }) } };
  const guard: setCase.IPose = { ...pose, hands: { left: fist({ ...limbs.reach(0.086, -0.103, 0.724) }), right: fist({ ...limbs.reach(0.138, 0.034, 0.414) }) }, feet: [chestTurned(-35)] };
  return form("martial-taekwondo-reset", {
    stance: { left: { z: 0.462 }, right: { turn: -45 }, first: "right", pose }, positions: [{ ...guard, hips: limbs.legs({ y: -0.118, z: 0.215 }), name: "stroke", arrives: 0.35 }, { ...guard, name: "relax", arrives: 0.4 }],
    also: [
      ...ahead("left", 0.462), bodySeen.moved("hips", "set/stroke", "set/relax", { least: limbs.leg(0.011) }, AXES.up), bodySeen.past("leftUpperArm", "rightUpperArm", AXES.ahead, "set/stroke", { least: limbs.leg(0.162) }),
      ...["set/stroke", "set/relax"].flatMap((when) => [bodySeen.past("leftUpperArm", "leftPalm", AXES.up, when, { least: limbs.arm(0.259) }), bodySeen.past("leftPalm", "rightPalm", AXES.ahead, when, { least: limbs.arm(0.087) })]),
    ],
  });
}

/** Both fists stay before the brows while the weight rocks back and ahead. */
function muayThai(): IStagedCase {
  const pose: setCase.IPose = { hips: limbs.legs({ y: -0.054, z: 0.194 }), arms: HANGING, hands: { left: fist({ ...limbs.reach(0.172, 0.517, 0.621) }, STEEP), right: fist({ ...limbs.reach(0.172, 0.483, 0.414) }, STEEP) } };
  return form("martial-muay-thai-reset", {
    stance: { left: { z: 0.366 }, right: { turn: -30 }, first: "right", pose }, positions: [{ ...pose, hips: limbs.legs({ y: -0.054, z: 0.097 }), name: "stroke", arrives: 0.35 }, { ...pose, name: "relax", arrives: 0.35 }],
    also: [
      ...ahead("left", 0.366), bodySeen.moved("hips", "set/stance", "set/stroke", { most: limbs.leg(-0.054) }, AXES.ahead), bodySeen.moved("hips", "set/stroke", "set/relax", { least: limbs.leg(0.054) }, AXES.ahead),
      ...SIDES.map((side) => bodySeen.past(`${side}Palm`, `${side}UpperArm`, AXES.up, ["set/stance", "set/relax"], { least: limbs.arm(0.069) })), bodySeen.past("leftPalm", "rightPalm", AXES.ahead, "set/relax", { least: 0 }),
    ],
  });
}

/** One foot swings back, the hand of its side guards the face, and the body sinks and rises between the feet. */
function ginga(lead: AutoMovieBodySide): IStagedCase {
  const front: AutoMovieBodySide = otherOf(lead);
  const pose: setCase.IPose = {
    hips: limbs.legs({ y: -0.215, z: -0.258 }), chest: limbs.legs({ z: -0.129 }), arms: HANGING,
    hands: { [lead]: { fingers: FINGERS.flat, at: { ...limbs.reach(-0.069, 0.517, 0.552), fingers: { x: -0.4, y: 0.9, z: 0 }, palm: AXES.ahead } }, [front]: { fingers: FINGERS.eased, at: { ...limbs.reach(0.655, -0.241, -0.345), fingers: { x: 0.3, y: -0.8, z: -0.5 }, palm: AXES.back } } },
  };
  return form(`martial-ginga-${lead}`, {
    stance: { [lead]: { x: 0.08 * outOf(lead), z: -0.6 }, first: lead, pose }, positions: [{ ...pose, hips: limbs.legs({ y: -0.29, z: -0.28 }), name: "stroke", arrives: 0.45 }, { ...pose, name: "relax", arrives: 0.45 }],
    also: [
      ...ahead(front, 0.645), ...["set/stance", "set/stroke", "set/relax"].map((when) => bodySeen.bent(`${front}LowerLeg`, when, 45, 120)), bodySeen.moved("hips", "set/stance", "set/stroke", { most: limbs.leg(-0.022) }, AXES.up),
      bodySeen.past(`${lead}Palm`, `${front}Palm`, AXES.ahead, "set/stroke", { least: limbs.arm(0.207) }), bodySeen.past(`${lead}Palm`, `${front}Palm`, AXES.up, "set/stroke", { least: limbs.arm(0.5) }), bodySeen.past(`${lead}Palm`, `${lead}UpperArm`, AXES.up, "set/stroke", { least: 0 }),
    ],
  });
}

/** From a wide squat one leg goes up to the side over the other foot, comes down, and the hips sink deep. */
function shiko(lead: AutoMovieBodySide): IStagedCase {
  const wider = 0.441;
  const other: AutoMovieBodySide = otherOf(lead);
  const over: number = outOf(other) * (wider + 0.075);
  const pose: setCase.IPose = { hips: limbs.legs({ y: -0.323, z: -0.086 }), chest: limbs.legs({ z: 0.065 }), arms: HANGING, hands: onThighs() };
  return form(`martial-shiko-${lead}`, {
    stance: { left: { x: wider }, right: { x: -wider }, pose }, lifts: [lead, "shifts", "raised", "plants"],
    positions: [
      { ...pose, hips: limbs.legs({ x: over, y: -0.108 }), chest: limbs.legs({ x: over + 0.054 * outOf(other), z: 0.054 }), name: "shifts", arrives: 0.6 },
      { ...pose, hips: limbs.legs({ x: over, y: -0.032 }), chest: limbs.legs({ x: over + 0.215 * outOf(other), z: 0.032 }), feet: [footRaised(lead, limbs.legs({ x: over + 0.753 * outOf(lead), y: 0.452 }))], name: "raised", arrives: 0.7 },
      { ...pose, hips: limbs.legs({ y: -0.29, z: -0.065 }), name: "plants", arrives: 0.5 }, { ...pose, hips: limbs.legs({ y: -0.452, z: -0.129 }), chest: limbs.legs({ z: 0.108 }), name: "stroke", arrives: 0.35 }, { ...pose, name: "relax", arrives: 0.5 },
    ],
    also: [
      bodySeen.past(`${lead}Sole`, `${other}Sole`, AXES.up, "set/raised", { least: limbs.leg(0.323) }), bodySeen.leans(`${lead}UpperLeg`, `${lead}LowerLeg`, AXES.down, "set/raised", { least: 50 }), bodySeen.apart("leftSole", "rightSole", "set/stroke", { least: limbs.leg(1.022), most: limbs.leg(1.129) }),
      ...SIDES.map((side) => bodySeen.bent(`${side}LowerLeg`, "set/stroke", 80, 125)), bodySeen.moved("hips", "set/stance", "set/stroke", { most: limbs.leg(-0.033) }, AXES.up), bodySeen.moved("hips", "set/stroke", "set/relax", { least: limbs.leg(0.033) }, AXES.up),
    ],
  });
}

/** The author states each position: a wide stand, down over 0.6 s with flat hands, and up again. */
function linked(): IStagedCase {
  const pose: setCase.IPose = { ...HORSE.pose, hands: onThighs() };
  return form("martial-linked-staged", {
    stance: { ...HORSE, pose }, positions: [{ ...pose, hips: limbs.legs({ x: 0.333, y: -0.344, z: -0.054 }), name: "stroke", arrives: 0.6 }, { ...pose, name: "relax", arrives: 0.6 }],
    also: [...wide(0.86, "stroke"), bodySeen.bent("leftLowerLeg", "set/stroke", 70, 110)],
  });
}

/** One foot is as far ahead of the other one as stated, from the stance to the end. */
function ahead(front: AutoMovieBodySide, legs: number): readonly IAutoMovieStagingStatement[] {
  return [bodySeen.past(`${front}Sole`, `${otherOf(front)}Sole`, AXES.ahead, "set/stance", { least: limbs.leg(legs - 0.043), most: limbs.leg(legs + 0.043) })];
}

function wide(legs: number, when: string = "stance"): readonly IAutoMovieStagingStatement[] {
  return [bodySeen.apart("leftSole", "rightSole", `set/${when}`, { least: limbs.leg(legs - 0.032), most: limbs.leg(legs + 0.032) }), ...SIDES.map((side) => bodySeen.bent(`${side}LowerLeg`, `set/${when}`, 15, 110))];
}

/** The hips go ahead and come back, and the knee of the leg that bears them bends. */
function shifts(): readonly IAutoMovieStagingStatement[] {
  return [
    bodySeen.moved("hips", "set/stance", "set/stroke", { least: limbs.leg(0.054) }, AXES.ahead), bodySeen.moved("hips", "set/stroke", "set/relax", { most: limbs.leg(-0.054) }, AXES.ahead),
    bodySeen.bent("leftLowerLeg", "set/stroke", 38, 85), bodySeen.bent("rightLowerLeg", "set/relax", 38, 85),
  ];
}

function chambered(side: AutoMovieBodySide, when: string): readonly IAutoMovieStagingStatement[] {
  return [bodySeen.past(`${side}UpperArm`, `${side}Palm`, AXES.up, when, { least: 0 }), bodySeen.bent(`${side}LowerArm`, when, 70, 148)];
}

function extended(side: AutoMovieBodySide, when: string): readonly IAutoMovieStagingStatement[] {
  return [bodySeen.past(`${side}Palm`, `${side}UpperArm`, AXES.ahead, when, { least: limbs.arm(0.794) })];
}

/** One fist straight out before the chest and the other one at the ribs. */
function punched(side: AutoMovieBodySide): IHands {
  return { [side]: fist({ ...limbs.reach(0.103, 0.293, 0.931) }, { fingers: AXES.ahead, palm: AXES.down }), [otherOf(side)]: CHAMBERED };
}

/** A fist at a place of the chest, with the thumb up unless it is stated. */
function fist(place: Pick<handAt.IPlace, "out" | "up" | "ahead">, turn: Pick<handAt.IPlace, "fingers" | "palm"> = { fingers: AXES.ahead, palm: handAt.INWARD }): handCase.IHand {
  return { fingers: FINGERS.fist, at: { ...place, ...turn } };
}

/** Both palms look ahead. */
function palms(place: Pick<handAt.IPlace, "out" | "up" | "ahead">): IHands {
  const hand: handCase.IHand = { fingers: FINGERS.eased, at: { ...place, fingers: { x: 0, y: 1, z: 0.2 }, palm: AXES.ahead } };
  return { left: hand, right: hand };
}

/** Both hands over the thighs of a wide squat. */
function onThighs(): IHands {
  const hand: handCase.IHand = { fingers: FINGERS.flat, at: { ...limbs.reach(0.517, -0.483, 0.379), fingers: { x: 0.2, y: -0.2, z: 1 }, palm: AXES.down } };
  return { left: hand, right: hand };
}

/** The chest turns to the left by degrees. */
function chestTurned(degrees: number): IAutoMovieMotionPlacing {
  return { frame: onPart("a", "chest"), in: held(onPart("a", "chest"), STAGE_START), place: {}, facing: degrees, spread: { distance: 0.04, angle: 8 } };
}

const STEEP: Pick<handAt.IPlace, "fingers" | "palm"> = { fingers: { x: 0, y: 1, z: 0.3 }, palm: handAt.INWARD };

/** A fist at the ribs with the palm up. */
const CHAMBERED: handCase.IHand = fist({ ...limbs.reach(0.345, -0.155, 0) }, { fingers: AXES.ahead, palm: AXES.up });

/** Feet 0.8 m apart, both knees bent, and both fists at the ribs. */
const LEG = limbs.legOf("a");
const HORSE: stanceWay.IStance = { left: { x: 0.667 }, first: "left", pose: { hips: limbs.legs({ x: 0.333, y: -0.237 }), arms: HANGING, hands: { left: CHAMBERED, right: CHAMBERED } } };

/** One foot 0.67 m ahead, and the weight over it. */
const LONG: stanceWay.IStance = { left: { z: 0.72 }, right: { turn: -30 }, first: "right", pose: { hips: limbs.legs({ y: -0.183, z: 0.516 }), arms: HANGING, hands: { left: CHAMBERED, right: CHAMBERED } } };

/** The weight over the leg behind and over that ahead. */
const BACK: setCase.IPose = { hips: limbs.legs({ y: -0.172, z: 0.215 }), arms: HANGING };
const FORE: setCase.IPose = { hips: limbs.legs({ y: -0.172, z: 0.462 }), arms: HANGING };
