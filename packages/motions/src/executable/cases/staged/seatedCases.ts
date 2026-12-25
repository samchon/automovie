import { AutoMovieArchetypeSeat } from "@automovie/archetypes";
import type { AutoMovieBodySide } from "@automovie/interface";

import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import { bodySeen as seen } from "./bodySeen";
import { chairArms } from "./chairArms";
import { floorWay } from "./floorWay";
import { footRaised } from "./footRaised";
import { footing } from "./footing";
import { limbs } from "./limbs";
import { playRows } from "./playRows";
import { pulsed } from "./pulsed";
import { seatWay } from "./seatWay";
import { seated } from "./seated";
import { setCase } from "./setCase";
import { tilted } from "../../../internal/whole-body/tilted";
import { outOf } from "../../../internal/whole-body/outOf";
import { HANGING } from "../../../internal/whole-body/HANGING";

/**
 * Changes of what bears a sitter: up from a seat with the hands on the thighs or on the arms of the
 * chair, along the seat, onto a high stool with a bar for the feet, an ankle over the other knee and
 * a bouncing heel.
 *
 * All sizes, degrees and seconds are chosen.
 */
export function seatedCases(): readonly IStagedCase[] {
  return [rises("thighs"), rises("armrests"), shifts("right"), shifts("left"), mounts(), crosses(), bounces()];
}

/** The seat is left after 0.9 s, and the body stands after 2.15 s. */
function rises(push: "thighs" | "armrests"): IStagedCase {
  const [seatOff, standing, still] = [0.9, 2.15, setCase.BEGIN];
  const meets = push === "armrests" ? chairArms.palms() : chairArms.onThighs();
  const hands = { left: {}, right: {} } as const;
  return seated(setCase(`seated-rise-${push}`, {
    positions: [
      { ...seatWay.gathered(0.3), hands, meets, name: "seatOff", arrives: seatOff - still }, { ...seatWay.rising(), hands, meets, name: "halfway", arrives: 0.6 },
      { ...seatWay.risen(), name: "standing", arrives: standing - seatOff - 0.6 }, { ...seatWay.risen(), name: "stood", arrives: 0.35 },
    ],
    contacts: [...seatWay.feet(), seatWay.bears({ from: "begin", to: "seatOff", sets: null })], balanced: [{ bodies: ["a"], from: "standing", to: null }],
    also: [seen.moved(onPart("a"), "set/seatOff", "set/standing", { least: limbs.leg(0.27) }, AXES.up)],
  }), push === "armrests" ? "armchair" : "stool");
}

/** The hips come off the seat, go a little way along it and sit down again. */
function shifts(side: AutoMovieBodySide): IStagedCase {
  const x: number = 0.055 * outOf(side);
  return seated(setCase(`seated-shift-${side}`, {
    positions: [
      { ...seatWay.gathered(0.24), name: "seatOff", arrives: 0.35 }, { ...seatWay.gathered(0.26), hips: limbs.legs({ x: x / 2, y: 0.03 }), chest: limbs.legs({ x: x / 2, z: 0.29 }), name: "over", arrives: 0.28 },
      { ...seatWay.gathered(0.2), hips: limbs.legs({ x }), chest: limbs.legs({ x, z: 0.22 }), name: "seatContact", arrives: 0.27 }, { hips: limbs.legs({ x }), chest: limbs.legs({ x }), arms: HANGING, name: "seated", arrives: 0.4 },
    ],
    contacts: [...seatWay.feet(), seatWay.bears({ from: "begin", to: "seatOff", sets: null }), seatWay.bears({ from: "seatContact", to: null, sets: "over" })], balanced: [],
  }));
}

/** Down on a seat 0.59 m high, and then each foot up onto its own half of the bar. */
function mounts(): IStagedCase {
  const [seat, width, drop, z] = [0.585, 0.35, 0.43, -0.42] as const;
  /** The stool says where the hips are. */
  const over: IAutoMovieMotionPlacing = { frame: onPart("a"), in: onPart("stool", "seat"), place: { x: 0, z: 0 }, spread: { distance: 0.06, angle: 15 } };
  const on = { hips: null, chest: { z }, feet: [over], arms: HANGING } as const;
  const raised = (side: AutoMovieBodySide) => footRaised(side, { y: seat - drop + 0.06, z: 0 });
  return setCase("seated-mount-stool", {
    beside: () => [placeModel({ declaration: AutoMovieArchetypeSeat.create({ location: here(), id: "stool", kind: "barStool", mass: 6, seatHeight: seat, seatWidth: width, footrestDrop: drop }), at: { x: 0, y: 0, z: z - 0.04 }, fixed: true })],
    positions: [
      { hips: { y: limbs.leg(-0.13), z: z * 0.7 }, chest: limbs.legs({ z: 0.05 }), arms: [30, 10], name: "lowers", arrives: 0.8 }, { ...on, chest: { z: z + 0.15 }, name: "seatContact", arrives: 0.6 }, { ...on, name: "sits", arrives: 0.4 },
      { ...on, feet: [over, raised("left")], name: "lifts left", arrives: 0.3 }, { ...on, name: "left up", arrives: 0.3 }, { ...on, feet: [over, raised("right")], name: "lifts right", arrives: 0.3 },
      { ...on, name: "seated", arrives: 0.3 }, { ...on, name: "rests", arrives: 0.5 },
    ],
    contacts: [
      seatWay.bears({ from: "seatContact", to: null, sets: "lowers" }, onPart("stool", "seat")),
      ...SIDES.flatMap((side) => [
        ...FOOT_PARTS.map((part) => footing(`${side}${part}`, {}, { from: "begin", to: side === "left" ? "sits" : "left up", sets: null })),
        { a: onPart("stool", `${side}Footrest`), b: onPart("a", `${side}Sole`), hold: tilted(40), from: side === "left" ? "left up" : "seated", to: null, sets: null },
      ]),
    ],
    balanced: [{ bodies: ["a"], from: "begin", to: "lowers" }],
  });
}

/** The right ankle lies on the left thigh over the knee, and the foot goes back to its place. */
function crosses(): IStagedCase {
  const rests = { hips: {}, chest: limbs.legs({ z: -0.04 }), arms: HANGING } as const;
  const ankle = ["rightFoot", shifted(onPart("a", "leftKnee"), limbs.legs({ y: 0.05, z: 0.05 }))] as const;
  return seated(setCase("seated-ankle-over-knee", {
    positions: [
      { ...rests, name: "loads", arrives: 0.15 }, { ...rests, feet: [footRaised("right", limbs.legs({ y: 0.44, z: 0.11 }))], name: "lifts", arrives: 0.5 }, { ...rests, meets: [ankle], name: "ankleContact", arrives: 0.4 },
      { ...rests, meets: [ankle], name: "ankleRelease", arrives: 1.5 }, { ...rests, feet: [footRaised("right", limbs.legs({ y: 0.38, z: 0.11 }))], name: "comes down", arrives: 0.45 }, { ...rests, name: "footDown", arrives: 0.5 },
    ],
    contacts: [
      seatWay.bears({ from: "begin", to: null, sets: null }), ...FOOT_PARTS.map((part) => footing(`left${part}`, {}, { from: "begin", to: null, sets: null })),
      ...FOOT_PARTS.flatMap((part) => [footing(`right${part}`, {}, { from: "begin", to: "loads", sets: null }), footing(`right${part}`, {}, { from: "footDown", to: null, sets: null })]),
    ],
    balanced: [],
    also: [seen.past("rightKnee", onPart("a", "rightUpperLeg"), { x: -1, y: 0, z: 0 }, "set/ankleContact", { least: limbs.leg(0.11) })],
  }));
}

/** Three times a second the left heel goes up over the ball of the foot, which stays. */
function bounces(): IStagedCase {
  const [count, cadence, rests] = [4, 3, { hips: {}, chest: {}, arms: HANGING }] as const;
  const down: playRows.IShown = { "leftFoot.flexion": 0 };
  return seated(setCase("seated-heel-bounce", {
    positions: [{ ...rests, name: "bounced", arrives: count / cadence }, { ...rests, name: "rests", arrives: 0.4 }],
    contacts: [
      seatWay.bears({ from: "begin", to: null, sets: null }), ...["rightHeel", "rightToePads"].map((part) => footing(part, {}, { from: "begin", to: null, sets: null })),
      floorWay.tucked("left", 0, { from: "begin", to: null, sets: null }),
    ],
    balanced: [],
    also: [playRows("bounces", setCase.BEGIN, pulsed(down, [{ "leftFoot.flexion": -15 }], { count, seconds: 1 / cadence })), seen.moved("leftHeel", "bounces/key0", "bounces/key1", { least: limbs.leg(0.022) }, AXES.up)],
  }));
}

