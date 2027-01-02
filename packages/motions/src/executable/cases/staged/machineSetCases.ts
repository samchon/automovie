import { AutoMovieArchetypeCableMachine, AutoMovieArchetypeLegPress, AutoMovieArchetypeLeverMachine } from "@automovie/archetypes";
import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieBodySide, IAutoMovieDirections, IAutoMoviePartModel, IAutoMovieStagingValue } from "@automovie/interface";

import { ZERO } from "../../../internal/statement/ZERO";
import { OPEN } from "../../../internal/statement/OPEN";
import { bounded } from "../../../internal/statement/bounded";
import { shifted } from "../../../internal/statement/shifted";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { turnedBy } from "../../../internal/statement/turnedBy";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import type { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { outOf } from "../../../internal/whole-body/outOf";
import { ALWAYS } from "./ALWAYS";
import { AXES } from "./AXES";
import { GROUND_TOP } from "./GROUND_TOP";
import type { IStagedCase } from "./IStagedCase";
import { barGrip } from "./barGrip";
import { limbs } from "./limbs";
import { bodySeen } from "./bodySeen";
import { floorWay } from "./floorWay";
import { footing } from "./footing";
import { onSides } from "./onSides";
import { partModel } from "./partModel";
import { raisedAbout } from "./raisedAbout";
import { satCase } from "./satCase";
import { seatWay } from "./seatWay";
import { setCase } from "./setCase";
import { stanceWay } from "./stanceWay";
import { tilted } from "../../../internal/whole-body/tilted";
import { HANGING } from "../../../internal/whole-body/HANGING";
import { withJoints } from "./withJoints";

type IContact = AutoMovieMotionPassage.ICourse.IContact;
type IPosition = setCase.IPosition;

/** Where the middle of a handle is, up and ahead. */
type IPlace = readonly [y: number, z: number];

/**
 * Sets of two on machines that lift a stack by a cable or by a lever, and on a leg press. Moment
 * `top<n>` is the effort of repetition `n`, counted from 1, and `bottom<n>` the end of the way back.
 *
 * All metres, degrees and seconds are chosen. A machine has its size. How far
 * hands, feet, elbows and chest go from its seat or from the ground grows with whoever works on it, so its joints end
 * elsewhere for somebody else: a small and a tall person work on three of them. Who works on a seat sits on it at the begin.
 */
export function machineSetCases(rest = floorWay.lain): readonly IStagedCase[] {
  const fitting: readonly IStagedCase[] = [seatedRow(), facePull(), legPress(rest)];
  return [
    pulldown(15, [1.58, -0.02], [1.1, 0.02]), pulldown(30, [1.5, -0.1], [1.06, -0.13]), pushdown(), proneCurl(), seatedCurl(rest), ...fitting,
    ...(["f-small", "m-tall"] as const).flatMap((person) => fitting.map(({ name, stage }): IStagedCase => ({ name: `${name}-${person}`, stage: () => stage(person) }))),
  ];
}

/** Under a high pulley the trunk leans back, and a wide bar comes down to the throat. */
function pulldown(lean: number, start: IPlace, effort: IPlace): IStagedCase {
  const hands = 0.9;
  const body: setCase.IPose = { hips: {}, chest: leant(lean), arms: HANGING, hands: onSides.round(SHAFT / 2) };
  const at = (place: IPlace): setCase.IPose => ({ ...body, feet: [handleAt(hands, place, { y: 0.5 })] });
  const [low, high]: readonly [setCase.IPose, setCase.IPose] = [at(start), at(effort)];
  return satCase(`machine-set-pulldown-${lean}`, { on: { x: 0, y: 0.5, z: 0 } }, {
    positions: [{ ...setCase.STANDS, hands: onSides.round(SHAFT / 2), name: "grips", arrives: 1 }, ...repeated(low, high)],
    contacts: [...sits(), ...gripped("grips", "still")], balanced: [], fingers: FINGERS.eased,
    beside: () => [cableMachine({
      height: 2.21, width: 1.067, depth: 0.75, massKg: 230, selected: 45, ratio: 1, low: 2.05, high: 2.05, reach: 0.55, hang: 0.47, draw: 1, handleLength: 1.2, handleDiameter: SHAFT, hands, hand: 0.1,
      seat: { height: 0.5, width: 0.4, depth: 0.35, thickness: 0.06, ahead: 0.35, knees: { rise: 0.24, ahead: 0.14, diameter: 0.12 } },
    }, 0.525)],
    also: [
      ...leaning(lean),
      ...both((side) => [
        ...LOWS.map((when) => bodySeen.bent(`${side}LowerArm`, when, -5, 40)), ...TOPS.map((when) => bodySeen.past(gripOf(side), "throat", AXES.up, when, { least: limbs.metre(-0.25), most: limbs.metre(0.05) })), ...TOPS.map((when) => bodySeen.past(`${side}LowerArm`, `${side}UpperArm`, AXES.up, when, { most: limbs.metre(-0.12) })),
      ]),
      ...rises(effort[0] - start[0]),
    ],
  });
}

/** From long arms to the abdomen over a trunk that stays upright, with the elbows close to it. */
function seatedRow(): IStagedCase {
  const at = (place: IPlace, elbow?: IPlace): setCase.IPose => ({ ...setCase.STANDS, hands: onSides.round(SHAFT / 2), feet: [handleAt(HANDS, place, { y: 0.4 }), ...(elbow === undefined ? [] : both((side) => [overSeat(0.4, `${side}LowerArm`, { y: elbow[0] - 0.4, z: elbow[1] })]))] });
  return satCase("machine-set-seated-row", { on: { x: 0, y: 0.4, z: 0 } }, {
    // The handle hangs at the pulley beyond the knees, so the trunk goes to it first.
    positions: [{ hips: {}, chest: limbs.metres({ z: 0.26 }), arms: HANGING, hands: onSides.round(SHAFT / 2), name: "grips", arrives: 1.1 }, ...repeated(at([0.75, 0.48]), at([0.7, 0.17], [0.79, -0.13]))],
    contacts: [...sits(), ...gripped("grips", "still")], balanced: [], fingers: FINGERS.eased,
    beside: () => [cableMachine({
      height: 1.8, width: 0.7, depth: 0.75, massKg: 170, selected: 40, ratio: 1, low: 0.65, high: 0.65, reach: 0.45, hang: 0.1, draw: 0.95, handleLength: 0.5, handleDiameter: SHAFT, hands: HANDS, hand: 0.1,
      seat: { height: 0.4, width: 0.36, depth: 0.4, thickness: 0.06, ahead: 1 },
    }, 1.175)],
    also: [
      ...leaning(0),
      ...both((side) => [
        ...LOWS.map((when) => bodySeen.bent(`${side}LowerArm`, when, -5, 40)),
        ...TOPS.flatMap((when) => [
          bodySeen.past(gripOf(side), "abdomen", AXES.ahead, when, { least: limbs.metre(-0.02), most: limbs.metre(0.15) }), bodySeen.past(`${side}LowerArm`, `${side}UpperArm`, AXES.ahead, when, { most: limbs.metre(-0.08) }), bodySeen.past(`${side}LowerArm`, `${side}UpperArm`, AXES[side], when, { least: limbs.metre(-0.1), most: limbs.metre(0.15) }),
        ]),
      ]),
    ],
  });
}

/** The upper arms stay beside the trunk, and the forearms alone press the handle down. */
function pushdown(): IStagedCase {
  const at = (place: IPlace): setCase.IPose => ({ ...setCase.STANDS, hands: onSides.round(SHAFT / 2), feet: [handleAt(HANDS, place)] });
  return setCase("machine-set-pushdown", {
    positions: [{ ...setCase.STANDS, hands: onSides.round(SHAFT / 2), name: "grips", arrives: 0.9 }, ...repeated(at([1.21, 0.31]), at([0.875, 0.13]))],
    contacts: [...stands("begin"), ...gripped("grips", "still")], balanced: ALWAYS, fingers: FINGERS.eased, beside: () => [column(2.05, 0.48)],
    also: [
      ...leaning(0),
      ...both((side) => [
        ...[...LOWS, ...TOPS].map((when) => bodySeen.past(`${side}UpperArm`, `${side}LowerArm`, AXES.up, when, { least: limbs.metre(0.22) })), ...LOWS.map((when) => bodySeen.bent(`${side}LowerArm`, when, 80, 120)), ...TOPS.map((when) => bodySeen.bent(`${side}LowerArm`, when, -5, 30)),
      ]),
    ],
  });
}

/** Two steps back from the column with the handle, and then from long arms to the face, with the elbows out and level. */
function facePull(): IStagedCase {
  const [back, bent] = [-0.65, { y: -0.012, z: -0.65 }];
  const at = ([y, z]: IPlace, wide: boolean): setCase.IPose => ({ hips: bent, arms: HANGING, hands: onSides.round(SHAFT / 2), feet: [handleAt(HANDS, [y, z], { z: back }), ...(wide ? both((side) => [floorWay.raised(`${side}LowerArm`, limbs.metres({ x: 0.44 * outOf(side), y: 1.46 }))]) : [])] });
  const way = stanceWay.into({ left: { z: back }, right: { z: back }, pose: { hips: bent, arms: HANGING, hands: onSides.round(SHAFT / 2) } });
  const behind = ({ hips }: IPosition): number => (typeof hips?.z === "number" ? hips.z : 0);
  return setCase("machine-set-face-pull", {
    positions: [
      { ...setCase.STANDS, hands: onSides.round(SHAFT / 2), name: "grips", arrives: 0.9 },
      ...way.positions.map((position): IPosition => ({ ...position, feet: [...(position.feet ?? []), handleAt(HANDS, [1.42, 0.5], { z: behind(position) })] })), ...repeated(at([1.5, 0.55], false), at([1.58, 0.22], true)),
    ],
    contacts: [...way.contacts, ...way.on(null), ...gripped("grips", "still")], balanced: [...(way.balanced ?? []), { bodies: ["a"], from: "stance", to: null }], fingers: FINGERS.eased, beside: () => [column(1.6, 0.68)],
    also: [
      ...leaning(0),
      ...both((side) => [
        ...LOWS.map((when) => bodySeen.bent(`${side}LowerArm`, when, -5, 40)), ...[...LOWS, ...TOPS].map((when) => bodySeen.bent(`${side}LowerLeg`, when, 5, 25)),
        ...TOPS.flatMap((when) => [
          bodySeen.past(gripOf(side), "chin", AXES.ahead, when, { least: 0, most: limbs.metre(0.15) }), bodySeen.past(`${side}LowerArm`, `${side}UpperArm`, AXES.up, when, { least: limbs.metre(-0.1), most: limbs.metre(0.1) }), bodySeen.past(`${side}LowerArm`, `${side}UpperArm`, AXES[side], when, { least: limbs.metre(0.12) }),
        ]),
      ]),
    ],
  });
}

/** Back against the pad and hands on the holds, one foot after the other goes on the plate, and both press the sled up its rails. */
function legPress(rest: typeof floorWay.lain): IStagedCase {
  const lain: setCase.IPose = { hips: {}, chest: leant(40), arms: HANGING, hands: onSides.round(HOLD / 2), feet: [overSeat(0.35, "chest", { y: 0.35 })] };
  // The plate goes along rails that rise by 45 degrees, on a line through the joints of the hips. So its way is how far the legs reach.
  const pressed = (metres: number): setCase.IPose => ({ ...lain, feet: [...lain.feet!, { frame: onPart("machine", "leftFoot"), in: shifted({ type: "world" }, { y: 0.426 }), place: limbs.metres({ y: metres * Math.SQRT1_2, z: metres * Math.SQRT1_2 }), spread: { distance: 0.03, angle: 10 } }] });
  const raised = (side: AutoMovieBodySide): setCase.IPose => ({ ...lain, feet: [...lain.feet!, overSeat(0.35, `${side}Foot`, { y: 0.143, z: 0.273 })] });
  const plated = (side: AutoMovieBodySide, from: string): IContact => ({ a: onPart("machine", `${side}Foot`), b: onPart("a", `${side}Sole`), from, to: null, sets: null });
  return satCase("machine-set-leg-press", { on: { x: 0, y: 0.35, z: 0 } }, {
    positions: [
      { ...lain, name: "leans", arrives: 1 }, { ...raised("right"), name: "rightUp", arrives: 0.5 }, { ...lain, name: "rightOn", arrives: 0.4 }, { ...raised("left"), name: "leftUp", arrives: 0.5 }, { ...lain, name: "leftOn", arrives: 0.4 },
      ...repeated(pressed(0.63), pressed(0.92)),
    ],
    contacts: [
      seat(), back("leans", rest), plated("right", "rightOn"), plated("left", "leftOn"),
      ...FOOT_PARTS.flatMap((part) => [footing(`right${part}`, {}, { from: "begin", to: "leans", sets: null }), footing(`left${part}`, {}, { from: "begin", to: "rightOn", sets: null })]),
      // The thumbs are ahead.
      ...both((side) => [barGrip.touch(side, { on: onPart("machine", `${side}SeatGrip`), radius: HOLD / 2, turn: side === "left" ? 180 : 0 }, { from: "leans", to: null, sets: "still" })]),
    ],
    balanced: [], fingers: FINGERS.eased,
    beside: () => [placed(partModel("machine", AutoMovieArchetypeLegPress.part({
      incline: 45, rail: 1.35, gauge: 0.5, low: 0.25, ahead: 0.05, start: 0.42, travel: 0.6, tube: 0.06, massKg: 150, sledMass: 45, carriage: 0.3,
      seat: { height: 0.35, width: 0.45, depth: 0.35, thickness: 0.07 }, back: { length: 0.75, thickness: 0.07, lean: 40 },
      plate: { width: 0.75, height: 0.6, thickness: 0.005 }, pegs: { length: 0.3, diameter: 0.05, rise: 0.3 }, holds: { spacing: 0.56, height: 0.45, length: 0.12, diameter: HOLD },
    })), 0.24)],
    also: [bodySeen.moved("hips", "set/ready", ["set/ready", "set/rest2"], { most: 0.03 }), ...both((side) => [...LOWS.map((when) => bodySeen.bent(`${side}LowerLeg`, when, 70, 110)), ...TOPS.map((when) => bodySeen.bent(`${side}LowerLeg`, when, 3, 45))])],
  });
}

/** On the front over a long pad, with the knees at the axis of the lever, the shanks swing a roller up behind them. */
function proneCurl(): IStagedCase {
  // The pad runs ahead of the person, so the machine is turned to them.
  const pad = shifted(onPart("machine", "seat"), undefined, turnedBy("y", 180));
  const height: number = 0.5;
  /** Where the knees lie at the axis of the lever: height and metres ahead. */
  const knee: IPlace = [height + 0.1, 0.12];
  /** On the pad, with the hips and the chest so far ahead of the knees. */
  const along = (hips: number, chest: number): setCase.IPose =>
    ({ over: { y: height, z: knee[1] }, hips: limbs.metres({ y: 0.11 - limbs.HIPS, z: hips }), chest: limbs.metres({ z: chest }), arms: HANGING, hands: onSides.FREE, feet: [overSeat(height, "chest", { y: 0.11 })] });
  const lain: setCase.IPose = along(0.43, 0.74);
  const on = (part: string, from: string, sets: string): IContact => ({ ...floorWay.lain(part, { from, to: null, sets }), a: pad });
  return setCase("machine-set-leg-curl-prone", {
    positions: [
      { hips: limbs.metres({ y: -0.17, z: 0.1 }), chest: limbs.metres({ z: 0.4 }), arms: HANGING, hands: onSides.FREE, feet: [overSeat(height, "chest", { y: 0.33 })], name: "folds", arrives: 1 }, { ...along(0.38, 0.69), name: "slides", arrives: 0.9 },
      { ...lain, feet: [...lain.feet!, ...both((side) => [overSeat(height, `${side}Foot`, { y: -0.15, z: -0.25 })])], name: "lies", arrives: 0.7 },
      ...repeated(...curl(knee, 1, [5, 110], lain)),
    ],
    contacts: [
      ...both((side) => [footing(`${side}Heel`, {}, { from: "begin", to: "still", sets: null }), footing(`${side}ToePads`, {}, { from: "begin", to: "slides", sets: null }), floorWay.palm(side, { x: 0.16, z: 0.65 }, { from: "folds", to: null, sets: "still" }, pad), rolled(side, false)]),
      on("abdomen", "lies", "slides"), on("sternum", "slides", "folds"),
    ],
    balanced: [{ bodies: ["a"], from: "begin", to: "folds" }], fingers: FINGERS.eased,
    beside: () => [lever({
      seat: { height, width: 0.43, depth: 1.3, thickness: 0.05 }, pivot: { height: 0.56, ahead: 0.03 }, lever: { arm: 0.38, spacing: 0.52, start: 95, travel: 130, way: "raise" }, stack: { ...STACK, behind: 1.6 },
    }, 0.15, 180)],
    also: [
      ...curled(5, 110), ...[...LOWS, ...TOPS].map((when) => bodySeen.leans("hips", "neck", AXES.up, when, { least: 75, most: 105 })),
      ...both((side) => [...LOWS, ...TOPS].flatMap((when) => [bodySeen.past("hips", `${side}LowerLeg`, AXES.up, when, { least: limbs.metre(-0.1), most: limbs.metre(0.1) }), bodySeen.past(`${side}Sole`, GROUND_TOP, AXES.up, when, { least: limbs.metre(0.1) })])),
    ],
  });
}

/** Against a back pad, with the legs long over a roller, the shanks press it down and back under the seat. */
function seatedCurl(rest: typeof floorWay.lain): IStagedCase {
  const lain: setCase.IPose = { hips: {}, chest: leant(15), arms: HANGING };
  const [bends, knee]: readonly [readonly [number, number], IPlace] = [[5, 90], [0.575, 0.43]];
  return satCase("machine-set-leg-curl-seated", { on: { x: 0, y: 0.5, z: 0 }, legs: { UpperLeg: 84, LowerLeg: bends[0], Foot: 0 } }, {
    positions: [{ ...lain, feet: both((side) => [floorWay.raised(`${side}LowerLeg`, { y: knee[0], z: knee[1] })]), name: "leans", arrives: 0.8 }, ...repeated(...curl(knee, -1, bends, lain))],
    contacts: [seat(), back("leans", rest), ...both((side) => [rolled(side, true)])], balanced: [], fingers: FINGERS.eased,
    beside: () => [lever({
      seat: { height: 0.5, width: 0.43, depth: 0.5, thickness: 0.05 }, back: { length: 0.5, thickness: 0.05, lean: 15 }, pivot: { height: 0.56, ahead: 0.03 }, lever: { arm: 0.36, spacing: 0.56, start: 75, travel: 110, way: "lower" },
      lap: { rise: 0.23, behind: 0.15, diameter: 0.11 }, stack: { ...STACK, behind: 0.95 },
    }, 0.4, 0, [{ of: "lever", value: 5 }])],
    also: [
      ...curled(...bends), ...leaning(15),
      ...both((side) => [...LOWS, ...TOPS].flatMap((when) => [bodySeen.past(`${side}UpperLeg`, `${side}LowerLeg`, AXES.up, when, { least: limbs.metre(-0.12), most: limbs.metre(0.12) }), bodySeen.past(`${side}Sole`, GROUND_TOP, AXES.up, when, { least: limbs.metre(0.02) })])),
    ],
  });
}

/** Two repetitions from the end of the way back to the effort. */
function repeated(low: setCase.IPose, high: setCase.IPose): readonly IPosition[] {
  return [
    { ...low, name: "ready", arrives: 0.8 },
    ...setCase.TWICE.flatMap((n) => [{ ...high, name: `top${n}`, arrives: TEMPO.up }, { ...high, name: `held${n}`, arrives: TEMPO.pause }, { ...low, name: `bottom${n}`, arrives: TEMPO.down }, { ...low, name: `rest${n}`, arrives: TEMPO.stop }]),
  ];
}

/**
 * Both ends of a curl round knees that stay.
 *
 * @param way Whether the shanks point back along the ground as the knees are straight, and swing up, or point ahead and swing down.
 */
function curl([y, z]: IPlace, way: 1 | -1, bends: readonly [number, number], pose: setCase.IPose): readonly [setCase.IPose, setCase.IPose] {
  const at = (degrees: number): setCase.IPose => ({
    ...pose, feet: [...(pose.feet ?? []), ...both((side) => [
      floorWay.raised(`${side}LowerLeg`, { y, z }),
      raisedAbout(`${side}Foot`, { y, z }, limbs.metre(-way * SHANK), -degrees),
    ])],
  });
  return [at(bends[0]), at(bends[1])];
}

/** The back of a shank against the roller of the lever, over the heel. The limb slides along it a little, as both turn about axes of their own. */
function rolled(side: AutoMovieBodySide, seated: boolean): IContact {
  const out: number = 0.09 * outOf(side);
  return {
    a: shifted(onPart("machine", "roller"), { x: seated ? out : -out, y: ROLLER / 2 }, turnedBy("y", seated ? 180 : 0)),
    b: shifted(onPart("a", `${side}LowerLeg`), { y: -0.36, z: -0.05 }, turnedBy("x", -90)), hold: ROLLS, from: "ready", to: null, sets: seated ? "leans" : "lies",
  };
}

/** What is seen of a curl of both legs. */
function curled(start: number, effort: number): setCase.ISeen {
  return both((side) => [
    ...LOWS.map((when) => bodySeen.bent(`${side}LowerLeg`, when, start - 8, start + 8)), ...TOPS.map((when) => bodySeen.bent(`${side}LowerLeg`, when, effort - 8, effort + 8)),
    bodySeen.apart(`${side}Foot`, onPart("machine", "roller"), ["set/ready", "set/rest2"], { most: 0.3 }), bodySeen.moved(`${side}LowerLeg`, "set/ready", ["set/ready", "set/top1"], { most: 0.05 }),
  ]);
}

/** The trunk leans back by so many degrees at both ends of the way. */
function leaning(degrees: number): setCase.ISeen {
  return [...LOWS, ...TOPS].flatMap((when) => [bodySeen.leans("hips", "neck", AXES.up, when, { least: Math.max(0, degrees - 10), most: degrees + 10 }), ...(degrees === 0 ? [] : [bodySeen.past("neck", "hips", AXES.ahead, when, { most: 0 })])]);
}

/** The handle goes up by so many metres, or down where they are negative. */
function rises(metres: number): setCase.ISeen {
  return both((side) => setCase.TWICE.map((n) => bodySeen.moved(gripOf(side), n === 1 ? "set/ready" : "set/rest1", `set/top${n}`, { least: limbs.metre(metres - 0.03), most: limbs.metre(metres + 0.03) }, AXES.up)));
}

/** The seat bears the body from the begin, with both feet on the ground. */
function sits(): readonly IContact[] {
  return [seat(), ...seatWay.feet()];
}

function seat(): IContact {
  return seatWay.bears({ from: "begin", to: null, sets: null }, onPart("machine", "seat"));
}

/** The upper back comes to the pad and stays there. */
function back(from: string, rest: typeof floorWay.lain): IContact {
  const contact = rest("upperBack", { from, to: null, sets: "still" });
  return { ...contact, a: onPart("machine", "backRest"), hold: { ...contact.hold, ...tilted(30) } };
}

function stands(from: string): readonly IContact[] {
  return both((side) => FOOT_PARTS.map((part) => footing(`${side}${part}`, {}, { from, to: null, sets: null })));
}

/** Both hands over the handle, with the thumbs to each other. */
function gripped(from: string, sets: string): readonly IContact[] {
  return both((side) => [barGrip.touch(side, { on: gripOf(side), radius: SHAFT / 2 }, { from, to: null, sets })]);
}

function gripOf(side: AutoMovieBodySide): ReturnType<typeof onPart> {
  return onPart("machine", `${side}Grip`);
}

/**
 * The middle of the handle at a height, some metres ahead, as `limbs.metres` counts them.
 *
 * @param from What bears the person, metres of the scene. From there the place grows with them.
 */
function handleAt(hands: number, [y, z]: IPlace, { y: seat = 0, z: back = 0 }: { readonly y?: number; readonly z?: number } = {}): IAutoMovieMotionPlacing {
  return { frame: shifted(onPart("machine", "leftGrip"), { x: -hands / 2 }), in: shifted({ type: "world" }, { y: seat, z: back }), place: { x: 0, ...limbs.metres({ y: y - seat, z }) }, spread: { distance: 0.03, angle: 10 } };
}

/** A part of the body at a place over a seat that is some metres high. The place grows with the body. */
function overSeat(seat: number, part: string, { y, z }: { readonly y: number; readonly z?: number }): IAutoMovieMotionPlacing {
  return { ...floorWay.raised(part, limbs.metres({ y, ...(z === undefined ? {} : { z }) })), in: shifted(GROUND_TOP, { y: seat }) };
}

/** The chest behind the hips while the trunk leans back by so many degrees. */
function leant(degrees: number): NonNullable<setCase.IPose["chest"]> {
  return limbs.metres({ z: -LINK * AutoMovieGeometryMath.sin(radians(degrees)) });
}

/** A column with a short handle, whose pulley is at a height. */
function column(pulley: number, ahead: number): IPlacedModel {
  return cableMachine({
    height: 2.2, width: 0.7, depth: 0.75, massKg: 180, selected: 20, ratio: 2, low: pulley, high: pulley, reach: 0.18, hang: 0.2, draw: 2, handleLength: 0.5, handleDiameter: SHAFT, hands: HANDS, hand: 0.1,
  }, ahead);
}

function cableMachine(form: Omit<AutoMovieArchetypeCableMachine.IPartParams, "tube" | "stackMass" | "stackWidth" | "stackDepth" | "stackHeight" | "pulley" | "cable">, ahead: number): IPlacedModel {
  return placed(partModel("machine", AutoMovieArchetypeCableMachine.part({ tube: 0.06, stackMass: 90, stackWidth: 0.3, stackDepth: 0.15, stackHeight: 0.9, pulley: 0.12, cable: 0.006, ...form })), ahead);
}

function lever(form: Pick<AutoMovieArchetypeLeverMachine.IPartParams, "seat" | "back" | "pivot" | "lever" | "lap" | "stack">, ahead: number, facing: number, values: readonly IAutoMovieStagingValue[] = []): IPlacedModel {
  return withJoints(placed(partModel("machine", AutoMovieArchetypeLeverMachine.part({ tube: 0.06, massKg: 170, end: { type: "roller", diameter: ROLLER }, ...form })), ahead, facing), values);
}

/** A machine that stands some metres ahead of the person. */
function placed(declaration: IAutoMoviePartModel, ahead: number, facing: number = 0): IPlacedModel {
  return placeModel({ declaration, at: { x: 0, y: 0, z: ahead }, facing, fixed: true });
}

function both<T>(of: (side: AutoMovieBodySide) => readonly T[]): readonly T[] {
  return SIDES.flatMap(of);
}

function radians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

const TEMPO = { up: 1.1, pause: 0.5, down: 1.6, stop: 0.3 } as const;
const LOWS: readonly string[] = ["set/ready", "set/bottom1", "set/bottom2"];
const TOPS: readonly string[] = ["set/top1", "set/held1", "set/top2"];

/** Metres from the hips to the chest, and from the knee to the ankle, as `limbs.metres` counts them. */
const LINK: number = 0.31;
const SHANK: number = 0.43;

/** Metres between both hands on a short handle, and across a handle, a hold and a roller. */
const HANDS: number = 0.36;
const SHAFT: number = 0.028;
const HOLD: number = 0.032;
const ROLLER: number = 0.11;

const STACK = { mass: 90, selected: 30, width: 0.3, depth: 0.12, height: 0.5, rise: 0.35, top: 0.99 } as const;

const ROLLS: IAutoMovieDirections = { x: bounded(0.05), y: ZERO, z: bounded(0.08), turnX: OPEN, turnY: bounded(20), turnZ: bounded(15) };
