import { AutoMovieArchetypeBench, AutoMovieArchetypeStartingBlock } from "@automovie/archetypes";
import type { AutoMovieBodySide } from "@automovie/interface";

import { OPEN } from "../../../internal/statement/OPEN";
import { ZERO } from "../../../internal/statement/ZERO";
import { facing } from "../../../internal/statement/facing";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { outOf } from "../../../internal/whole-body/outOf";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { ALWAYS } from "./ALWAYS";
import { AXES } from "./AXES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { GROUND_TOP } from "./GROUND_TOP";
import type { IStagedCase } from "./IStagedCase";
import { beat } from "../../../internal/whole-body/beat";
import { bodySeen } from "./bodySeen";
import { companyCase } from "./companyCase";
import { floorWay } from "./floorWay";
import { foothold } from "../../../internal/whole-body/foothold";
import { footRaised } from "./footRaised";
import { footing } from "./footing";
import { inHand } from "./inHand";
import { limbs } from "./limbs";
import { onSides } from "./onSides";
import { partModel } from "./partModel";
import { setCase } from "./setCase";
import { stanceWay } from "./stanceWay";
import { tilted } from "../../../internal/whole-body/tilted";
import { tumbleWay } from "./tumbleWay";
import { HANGING } from "../../../internal/whole-body/HANGING";
import { ON_FACE } from "./ON_FACE";

type IContact = AutoMovieMotionPassage.ICourse.IContact;

/**
 * Dives of a keeper, a sliding tackle, a crouched start, two stances of fielders, a vault over a
 * bench and the turns of a hammer thrower.
 *
 * All places, degrees and seconds are chosen. Those of the body grow with whoever acts, and those
 * of what stands there do not.
 */
export function sportCases(): readonly IStagedCase[] {
  return [...SIDES.map(dives), starts(), tackles(), crouches(), scoops(), vaults()];
}

/** Off both feet to one side, with both hands ahead, and down on that side of the body. */
function dives(side: AutoMovieBodySide): IStagedCase {
  const [o, other] = [outOf(side), otherOf(side)];
  const hands = (x: number, low: number, high: number) => ([[side, low], [other, high]] as const).map(([hand, y]) => ({ frame: onPart("a", `${hand}Palm`), in: { type: "world" }, place: limbs.metres({ x: x * o, y, z: 0.18 }), spread: { distance: 0.08, angle: 60 } }) as const);
  const lies = { root: tumbleWay.rootAt(limbs.metres({ x: 1.42 * o, z: 0 }), limbs.metre(0.17)), named: hands(2.4, 0.12, 0.28), turns: tumbleWay.tips("takeoff", "z", -85 * o) };
  return companyCase(`sport-keeper-dive-${side}`, {
    seconds: 3, persons: [{ id: "a", moves: true }],
    does: () => [
      AutoMovieMotionPassage.course({
        id: "set", location: here(), from: STAGE_START, balanced: [{ bodies: ["a"], from: "begin", to: "still" }],
        beats: [
          beat("still", 0.3), beat("low", 0.4, { root: setCase.hipsAt(limbs.metres({ x: 0.08 * o, y: -0.28, z: -0.08 })), sets: "still" }),
          beat("takeoff", 0.3, { root: tumbleWay.rootAt(limbs.metres({ x: 0.42 * o, z: 0 }), limbs.metre(0.72)), turns: tumbleWay.tips("low", "z", -40 * o) }),
          beat("touchdown", 0.5, lies), beat("slides", 0.5, { ...lies, root: tumbleWay.rootAt(limbs.metres({ x: 1.6 * o, z: 0 }), limbs.metre(0.16)) }), beat("rests", 0.7),
        ],
        contacts: [
          ...SIDES.map((foot) => footing(`${foot}Heel`, {}, { from: "begin", to: "low", sets: null })), footing(`${side}ToePads`, {}, { from: "begin", to: "takeoff", sets: null }), footing(`${other}ToePads`, {}, { from: "begin", to: "takeoff", sets: null }),
          ...["Hip", "ThighOuter", "UpperArmOuter"].map((part) => slid(`${side}${part}`, "touchdown", "takeoff")),
        ],
      }),
      bodySeen.moved(onPart("a"), "set/still", "set/touchdown", { most: limbs.metre(-0.3) }, AXES.up), bodySeen.moved(onPart("a"), "set/still", "set/touchdown", side === "left" ? { least: limbs.metre(0.3) } : { most: limbs.metre(-0.3) }, AXES.left),
      ...["UpperArm", "UpperLeg"].map((joint) => bodySeen.past(`${other}${joint}`, `${side}${joint}`, AXES.up, "set/touchdown", { least: 0 })),
    ],
  });
}

/** Off both feet ahead, and down on the right hip with both feet first, which slides on. */
function tackles(): IStagedCase {
  const feet = (z: number) => ([["right", 0.1, -0.1], ["left", 0.22, 0]] as const).map(([side, y, x]) => tumbleWay.foot(side, limbs.metres({ x, z }), limbs.metre(y)));
  const lies = { named: feet(2.25), turns: tumbleWay.tips("takeoff", "x", -62, -50) };
  return companyCase("sport-sliding-tackle", {
    seconds: 3, persons: [{ id: "a", moves: true }],
    does: () => [
      AutoMovieMotionPassage.course({
        id: "set", location: here(), from: STAGE_START, balanced: [{ bodies: ["a"], from: "begin", to: "still" }],
        beats: [
          beat("still", 0.3), beat("low", 0.4, { root: setCase.hipsAt(limbs.metres({ y: -0.26, z: -0.1 })), sets: "still" }), beat("takeoff", 0.3, { root: tumbleWay.rootAt(limbs.metres({ x: 0, z: 0.34 }), limbs.metre(0.74)), turns: tumbleWay.tips("low", "x", -12, -10) }),
          beat("touchdown", 0.45, { ...lies, root: tumbleWay.rootAt(limbs.metres({ x: 0, z: 1.45 }), limbs.metre(0.17)) }), beat("slides", 0.55, { root: tumbleWay.rootAt(limbs.metres({ x: 0, z: 1.95 }), limbs.metre(0.17)), named: feet(2.75), turns: tumbleWay.tips("touchdown", "x", -62, -50) }), beat("rests", 0.7),
        ],
        contacts: [
          ...SIDES.flatMap((foot) => [footing(`${foot}Heel`, {}, { from: "begin", to: "low", sets: null }), footing(`${foot}ToePads`, {}, { from: "begin", to: "takeoff", sets: null })]),
          ...["rightHip", "rightThighOuter"].map((part) => slid(part, "touchdown", "takeoff")),
        ],
      }),
      bodySeen.moved(onPart("a"), "set/still", "set/touchdown", { most: limbs.metre(-0.3) }, AXES.up), ...SIDES.map((side) => bodySeen.past(`${side}Foot`, onPart("a"), AXES.ahead, "set/touchdown", { least: limbs.metre(0.22) })),
      bodySeen.past("head", onPart("a"), AXES.ahead, "set/touchdown", { most: 0 }), bodySeen.past("leftUpperLeg", "rightUpperLeg", AXES.up, "set/touchdown", { least: 0 }), bodySeen.moved(onPart("a"), "set/touchdown", "set/rests", { least: limbs.metre(0.1) }, AXES.ahead),
    ],
  });
}

/**
 * Down with the hands behind the line, one foot after the other back into the blocks, up into the set position for a second,
 * and away: the hands leave first, then the foot behind, then the one in front.
 */
function starts(): IStagedCase {
  const LINE: number = 0.22;
  const set = { hips: limbs.metres({ y: -0.1, z: -0.24 }), chest: limbs.metres({ z: 0.06 }), arms: HANGING, hands: onSides.FREE };
  const handOf = (out: number, up: number, ahead: number) => ({ out: limbs.metre(out), up: limbs.metre(up), ahead: limbs.metre(ahead) });
  const tips = (side: AutoMovieBodySide): readonly IContact[] => ["ThumbTip", "IndexTip"].map((tip, index) => ({
    a: shifted(GROUND_TOP, { x: outOf(side) * (0.17 + 0.09 * index), z: LINE }), b: onPart("a", `${side}${tip}`), hold: { ...tilted(180), x: ZERO, y: ZERO, z: ZERO }, from: "folds", to: "gun", sets: "still",
  }));
  // The ball of the foot presses the lower half of its plate, with the toes down the plate and the heel free behind.
  const presses = (side: AutoMovieBodySide, plate: "front" | "rear", span: Pick<IContact, "from" | "to" | "sets">): IContact =>
    ({ a: shifted(facing(onPart("blocks", plate)), { z: 0.05 }), b: onPart("a", `${side}ToePads`), hold: foothold.HOLDS.ToePads, ...span });
  return setCase("sport-sprint-start", {
    positions: [
      { name: "folds", arrives: 0.9, hips: limbs.metres({ y: -0.52, z: -0.16 }), chest: limbs.metres({ z: 0.16 }), arms: HANGING, hands: onSides.FREE },
      { name: "leftUp", arrives: 0.25, hips: limbs.metres({ y: -0.46, z: -0.16 }), chest: limbs.metres({ z: 0.14 }), arms: HANGING, hands: onSides.FREE, feet: [footRaised("left", limbs.metres({ y: 0.14, z: -0.18 }))] }, { name: "leftIn", arrives: 0.25, hips: limbs.metres({ y: -0.42, z: -0.2 }), chest: limbs.metres({ z: 0.1 }), arms: HANGING, hands: onSides.FREE },
      { name: "rightUp", arrives: 0.25, hips: limbs.metres({ y: -0.4, z: -0.25 }), chest: limbs.metres({ z: 0.04 }), arms: HANGING, hands: onSides.FREE, feet: [footRaised("right", limbs.metres({ y: 0.14, z: -0.34 }))] }, { name: "rightIn", arrives: 0.25, hips: limbs.metres({ y: -0.4, z: -0.3 }), chest: limbs.metres({ z: 0 }), arms: HANGING, hands: onSides.FREE },
      { name: "marks", arrives: 0.5, hips: limbs.metres({ y: -0.45, z: -0.26 }), chest: limbs.metres({ z: 0.03 }), arms: HANGING, hands: onSides.FREE }, { name: "waits", arrives: 0.6, hips: limbs.metres({ y: -0.45, z: -0.26 }), chest: limbs.metres({ z: 0.03 }), arms: HANGING, hands: onSides.FREE },
      { ...set, name: "ready", arrives: 0.5 }, { ...set, name: "gun", arrives: 1 },
      { name: "rearOff", arrives: 0.17, hips: limbs.metres({ y: -0.11, z: -0.06 }), chest: limbs.metres({ z: 0.24 }), arms: [100, 60], hands: { right: { at: { ...handOf(0.24, -0.1, -0.25), fingers: AXES.down, palm: AXES.right } } } },
      { name: "exit", arrives: 0.18, hips: limbs.metres({ y: -0.13, z: 0.32 }), chest: limbs.metres({ z: 0.58 }), arms: [120, 70], hands: { right: { at: { ...handOf(0.26, 0, -0.3), fingers: AXES.down, palm: AXES.right } } }, feet: [footRaised("right", limbs.metres({ y: 0.32, z: 0.3 }))] },
      { name: "lands", arrives: 0.09, hips: null, chest: limbs.metres({ z: 0.9 }), arms: [60, 80] }, { name: "bears", arrives: 0.2, hips: limbs.metres({ y: -0.16, z: 0.8 }), chest: limbs.metres({ z: 0.98 }), arms: [0, 80] },
    ],
    contacts: [
      ...([["left", "folds"], ["right", "leftIn"]] as const).flatMap(([side, to]) => [footing(`${side}Heel`, {}, { from: "begin", to: "still", sets: null }), footing(`${side}ToePads`, {}, { from: "begin", to, sets: null })]),
      footing("rightToePads", limbs.metres({ z: 0.72 }), { from: "lands", to: null, sets: "exit" }),
    ].map(loosened).concat(
      presses("left", "front", { from: "leftIn", to: "exit", sets: "leftUp" }), presses("right", "rear", { from: "rightIn", to: "rearOff", sets: "rightUp" }),
      floorWay.knee("right", -0.24, { from: "marks", to: "waits", sets: "rightIn" }), SIDES.flatMap(tips),
    ),
    balanced: [{ bodies: ["a"], from: "begin", to: "folds" }],
    // The front plate stands 0.35 metres behind the line, and the runner stands before the blocks at first.
    beside: () => [placeModel({ declaration: partModel("blocks", AutoMovieArchetypeStartingBlock.part({ model: "PBS-01", frontFoot: "left", ...BLOCKS })), at: { x: 0, y: 0, z: LINE - 0.35 + BLOCKS.setback }, fixed: true })],
    also: [
      // Its clamps are locked on the rail.
      AutoMovieMotionPosture.show({ id: "clamps are locked", location: here(), from: STAGE_START, bends: [{ coordinate: { body: "blocks", of: "frontSlide" }, value: 0 }, { coordinate: { body: "blocks", of: "rearSlide" }, value: 0 }], arrives: 0, lasts: null }),
      // The front knee holds a right angle and the rear one 117 degrees.
      bodySeen.bent("leftLowerLeg", ["set/ready", "set/gun"], 80, 100), bodySeen.bent("rightLowerLeg", ["set/ready", "set/gun"], 52, 74),
      ...SIDES.flatMap((side) => ["Thumb", "Index"].map((digit) => bodySeen.past(`${side}${digit}Tip`, GROUND_TOP, AXES.up, ["set/ready", "set/gun"], { least: -0.01, most: 0.01 }))),
      ...SIDES.map((side) => bodySeen.past(`${side}Palm`, GROUND_TOP, AXES.up, "set/exit", { least: limbs.metre(0.15) })), bodySeen.moved(onPart("a"), "set/waits", "set/ready", { least: limbs.metre(0.2) }, AXES.up), bodySeen.moved(onPart("a"), "set/gun", "set/exit", { least: limbs.metre(0.4) }, AXES.ahead),
    ],
  });
}

/** Down onto the heels with the open left hand held out to the pitcher. */
function crouches(): IStagedCase {
  const low = {
    hips: limbs.metres({ y: -0.57, z: -0.14 }), chest: limbs.metres({ z: 0.06 }), arms: HANGING,
    hands: { left: { fingers: FINGERS.cupped, at: { out: limbs.metre(0), up: limbs.metre(0), ahead: limbs.metre(0.46), fingers: AXES.up, palm: AXES.ahead } }, right: { fingers: FINGERS.eased, at: { out: limbs.metre(0.24), up: limbs.metre(-0.25), ahead: limbs.metre(0.05), fingers: AXES.down, palm: AXES.right } } },
  } as const;
  return setCase("sport-baseball-catcherCrouch", {
    positions: [{ ...low, name: "low", arrives: 0.8 }, { ...low, name: "ready", arrives: 0.2 }, { ...low, name: "relax", arrives: 0.5 }, { name: "stood", arrives: 0.9, ...setCase.STANDS }],
    contacts: SIDES.flatMap((side) => [footing(`${side}Heel`, {}, { from: "begin", to: "still", sets: null }), loosened(footing(`${side}ToePads`, {}, { from: "begin", to: null, sets: null })), footing(`${side}Heel`, {}, { from: "stood", to: null, sets: "relax" })]),
    balanced: ALWAYS,
    also: [bodySeen.moved(onPart("a"), "set/still", "set/ready", { most: limbs.metre(-0.34) }, AXES.up), bodySeen.past("leftPalm", "chest", AXES.ahead, ["set/ready", "set/relax"], { least: limbs.metre(0.27) })],
  });
}

/** Wide and low, the fingers of the left hand on the ground before a ball that comes, and the right hand over it. */
function scoops(): IStagedCase {
  const low = {
    hips: limbs.metres({ y: -0.48, z: -0.3 }), chest: limbs.metres({ z: -0.03 }), arms: HANGING,
    hands: {
      left: { fingers: FINGERS.flat, at: { from: "world", surface: "MiddleTip", out: 0, up: 0.008, ahead: limbs.metre(0.42), fingers: { x: 0, y: -0.5, z: 0.87 }, palm: { x: 0, y: 0.87, z: 0.5 } } },
      right: { fingers: FINGERS.cupped, at: { from: "world", out: limbs.metre(0.06), up: limbs.metre(0.32), ahead: limbs.metre(0.3), fingers: AXES.ahead, palm: AXES.down } },
    },
  } as const;
  const { positions, contacts, on, balanced } = stanceWay.into({ by: limbs.legOf("a"), left: { x: limbs.inLegs(0.14) }, right: { x: limbs.inLegs(-0.14) }, pose: { hips: limbs.metres({ y: -0.08, z: -0.05 }), arms: HANGING } });
  return setCase("sport-baseball-groundBall", {
    positions: [...positions, { ...low, name: "low", arrives: 0.6 }, { ...low, name: "ready", arrives: 0.2 }, { ...low, name: "relax", arrives: 0.5 }, { name: "stood", arrives: 0.9, hips: limbs.metres({ y: -0.02 }), arms: HANGING }],
    contacts: [...contacts, ...on(null)], balanced,
    also: [
      bodySeen.moved(onPart("a"), "set/still", "set/ready", { most: limbs.metre(-0.17) }, AXES.up), bodySeen.past("leftMiddleTip", GROUND_TOP, AXES.up, ["set/ready", "set/relax"], { least: -0.01, most: 0.02 }),
      bodySeen.past("leftPalm", GROUND_TOP, AXES.up, ["set/ready", "set/relax"], { least: 0, most: limbs.metre(0.11) }), bodySeen.past("rightPalm", "leftPalm", AXES.up, ["set/ready", "set/relax"], { least: 0 }), bodySeen.past("leftPalm", "chest", AXES.ahead, ["set/ready", "set/relax"], { least: 0 }),
    ],
  });
}

/** The left palm and the right foot bear on a bench across the way, and the left foot goes through and lands beyond. */
function vaults(): IStagedCase {
  const [top, far] = [0.43, 1.15];

  // The body is so far over the bench as it is long, while it bears on it.
  const bends = { over: { y: top }, arms: HANGING, hands: { left: {} } } as const;
  const m = limbs.metre;
  return setCase("sport-step-vault", {
    positions: [
      { ...bends, name: "reaches", arrives: 0.7, hips: { x: m(-0.02), y: m(-0.71), z: 0.06 }, chest: { x: m(0.04), z: 0.3 } }, { ...bends, name: "lifts", arrives: 0.3, hips: { x: m(0.06), y: m(-0.69), z: 0.12 }, chest: { x: m(0.08), z: 0.36 }, feet: [footRaised("right", { y: top + 0.1, z: 0.26 })] },
      { ...bends, name: "stepped", arrives: 0.25, hips: { x: m(0.03), y: m(-0.63), z: 0.24 }, chest: { x: m(0.08), z: 0.47 } }, { ...bends, name: "through", arrives: 0.35, hips: { y: m(-0.45), z: 0.56 }, chest: { x: m(0.08), z: 0.8 }, feet: [footRaised("left", { y: top + 0.15, z: 0.56 })] },
      { name: "landed", arrives: 0.4, hips: { x: m(0.03), y: m(-0.09), z: 0.98 }, chest: { z: 1.06 }, arms: [10, 20] }, { name: "follows", arrives: 0.3, hips: { x: m(0.07), y: m(-0.03), z: far }, arms: HANGING, feet: [footRaised("right", { y: m(0.3), z: 0.95 })] },
      { name: "closed", arrives: 0.3, hips: { x: m(0.02), y: m(-0.02), z: far }, arms: HANGING }, { name: "stood", arrives: 0.4, hips: { z: far }, arms: HANGING },
    ],
    contacts: [
      ...FOOT_PARTS.flatMap((part) => [
        footing(`right${part}`, {}, { from: "begin", to: "reaches", sets: null }), footing(`right${part}`, { x: 0.02, y: top, z: 0.56 }, { from: "stepped", to: "landed", sets: "lifts" }), footing(`right${part}`, { z: far }, { from: "closed", to: null, sets: "follows" }),
        footing(`left${part}`, {}, { from: "begin", to: "stepped", sets: null }), footing(`left${part}`, { z: far }, { from: "landed", to: null, sets: "through" }),
      ]),
      floorWay.palm("left", { x: 0.3, z: 0.6 }, { from: "reaches", to: "through", sets: "still" }, shifted(GROUND_TOP, { y: top })),
    ],
    balanced: [{ bodies: ["a"], from: "begin", to: "reaches" }, { bodies: ["a"], from: "closed", to: null }],
    beside: () => [inHand.lying(partModel("bench", AutoMovieArchetypeBench.part({ length: 1.25, width: 0.3, height: top, massKg: 30, pad: 0.05, leg: 0.03, inset: 0.15, seat: 0.3 })), { at: { x: 0, y: 0, z: 0.6 }, facing: 90, fixed: true })],
    also: [
      bodySeen.past("leftPalm", onPart("bench", "top"), AXES.up, ["set/reaches", "set/through"], { least: -0.02, most: 0.03 }), bodySeen.past("rightSole", onPart("bench", "top"), AXES.up, ["set/stepped", "set/through"], { least: -0.02, most: 0.03 }),
      bodySeen.moved(onPart("a"), "set/still", "set/stood", { least: limbs.metre(0.6) }, AXES.ahead),
    ],
  });
}

/** A part of the skin that comes down on the ground and may slide over it. */
function slid(part: string, from: string, sets: string): IContact {
  return { a: GROUND_TOP, b: onPart("a", part), hold: { ...tilted(50), ...ON_FACE }, from, to: null, sets };
}

/** The foot may stand up over its toes. */
function loosened(contact: IContact): IContact {
  return typeof contact.b === "object" && contact.b.type === "body" && contact.b.frame?.endsWith("ToePads") === true ? { ...contact, hold: { ...contact.hold, turnX: OPEN } } : contact;
}

/** Metres from the front end of the rail to the front plate and from there to the rear one, and degrees by which each leans back. */
const BLOCKS = { setback: 0.1, spacing: 0.34, angle: 40, rearAngle: 25, plateThickness: 0.02 } as const;
