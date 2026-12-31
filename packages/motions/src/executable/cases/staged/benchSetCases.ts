import { AutoMovieArchetypeBench } from "@automovie/archetypes";
import type { AutoMovieBodySide, IAutoMovieVector3 } from "@automovie/interface";

import { ZERO } from "../../../internal/statement/ZERO";
import { at } from "../../../internal/statement/at";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import type { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import type { sized } from "../../../internal/whole-body/sized";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { FEET } from "../../../internal/whole-body/FEET";
import { AXES } from "./AXES";
import { GROUND_TOP } from "./GROUND_TOP";
import { inclined } from "./inclined";
import type { IStagedCase } from "./IStagedCase";
import { bodySeen } from "./bodySeen";
import { floorWay } from "./floorWay";
import { footRaised } from "./footRaised";
import { footing } from "./footing";
import { handAt } from "./handAt";
import { limbs } from "./limbs";
import { onSides } from "./onSides";
import { partModel } from "./partModel";
import { setCase } from "./setCase";
import { tilted } from "../../../internal/whole-body/tilted";
import { weightHeld } from "./weightHeld";
import { HANGING } from "../../../internal/whole-body/HANGING";
import { withJoints } from "./withJoints";
import { ON_FACE } from "./ON_FACE";

type IContact = AutoMovieMotionPassage.ICourse.IContact;
type IPosition = setCase.IPosition;
type IPlace = readonly [y: number, z: number];

/**
 * Sets with free weights on a bench. The person takes the weight standing, sits down on the front
 * end of the bench, lies back, and does each exercise twice.
 *
 * All metres, degrees and seconds are chosen. The scene says where the pad is. The hips, the chest,
 * the elbows, the hands and the bar in them go so far from the front end of the pad as is stated for
 * hips that stand 0.93 m high, and it grows with whoever lies there.
 */
export function benchSetCases(): readonly IStagedCase[] {
  return [
    barPress("bench-set-incline-press-45", 45, [0.9, -0.42], [0.38, -0.26]), barPress("bench-set-incline-press-30", 30, [0.81, -0.47], [0.34, -0.32]),
    // The author says how far it goes, and the exercise does not.
    barPress("bench-set-incline-press-half", 45, [0.9, -0.42], [0.7, -0.35], [0.08, 0.3]),
    dumbbellPress(0), dumbbellPress(30), chestFly(), pullover(), tricepsExtension(), ...SIDES.map(supportedRow), hipThrust(),
    // A thinner and a thicker bar come down to the same chest.
    benchPress("bench-press"), benchPress("bench-press-thin-bar", 0.025), benchPress("bench-press-thick-bar", 0.05),
  ];
}

/** The bar goes from the upper chest to straight arms over the shoulders. */
function barPress(name: string, incline: number, top: IPlace, low: IPlace, [least, most]: readonly [number, number] = [0.35, 0.7]): IStagedCase {
  return barSet(name, { incline, grip: 0.6 }, top, low, (n) => SIDES.flatMap((side) => [
    bodySeen.moved(weightHeld.gripAt(side), `set/bottom${n}`, `set/top${n}`, { least: limbs.metre(least), most: limbs.metre(most) }, AXES.up), bodySeen.bent(`${side}LowerArm`, `set/top${n}`, -2, 25), bodySeen.past(weightHeld.gripAt(side), `${side}UpperArm`, AXES.up, `set/top${n}`, { least: limbs.metre(0.4) }),
    bodySeen.past(weightHeld.gripAt(side), `${side}UpperArm`, AXES.ahead, `set/top${n}`, { least: limbs.metre(-0.12), most: limbs.metre(0.12) }), ...(most < 0.35 ? [] : [bodySeen.past(weightHeld.gripAt(side), "sternum", AXES.up, `set/bottom${n}`, { least: 0, most: limbs.metre(0.25) })]),
  ]));
}

/** One slow press on a flat bench, with a stop at the chest, where the bar lies on the skin. */
function benchPress(name: string, shaft: number = weightHeld.SHAFT): IStagedCase {
  const { positions, ...set } = lain({ incline: null, grip: 0.6, shaft });
  const touches: setCase.IPose = { ...lying(0), arms: HANGING, hands: onSides.round(shaft / 2), feet: [chestOn(0)] };
  const long: setCase.IPose = { ...touches, feet: [chestOn(0), barOver(0.6, [0.67, -0.48])] };
  return setCase(name, {
    ...set,
    positions: [...positions, { ...long, name: "ready", arrives: 0.8 }, { ...touches, name: "chest1", arrives: 0.75 }, { ...touches, name: "press1", arrives: 0.24 }, { ...long, name: "locked", arrives: 0.65 }],
    also: [weightHeld.onSkin("sternum", 0.6, at("set/ready"), at("set/chest1"), at("set/press1"), shaft), ...SIDES.flatMap((side) => [
      bodySeen.moved(weightHeld.gripAt(side), "set/press1", "set/locked", { least: limbs.metre(0.3) }, AXES.up), bodySeen.past(weightHeld.gripAt(side), "sternum", AXES.up, "set/chest1", { least: 0, most: limbs.metre(0.12) }), bodySeen.bent(`${side}LowerArm`, "set/locked", -2, 25),
    ])],
  });
}

/** Nearly straight arms go back beside the head with the bar and return. */
function pullover(): IStagedCase {
  return barSet("bench-set-pullover", { incline: 0, grip: 0.4, load: 5 }, [0.66, -0.5], [0.13, -1.03], (n) => SIDES.flatMap((side) => [
    bodySeen.bent(`${side}LowerArm`, `set/top${n}`, -2, 40), bodySeen.bent(`${side}LowerArm`, `set/bottom${n}`, -2, 45), bodySeen.past("crown", weightHeld.gripAt(side), AXES.ahead, `set/bottom${n}`, { least: limbs.metre(0.1) }), bodySeen.past(weightHeld.gripAt(side), `${side}UpperArm`, AXES.up, `set/bottom${n}`, { least: limbs.metre(-0.25), most: limbs.metre(0.25) }),
  ]));
}

/** The forearms alone go down to over the forehead, under upper arms that stay upright. */
function tricepsExtension(): IStagedCase {
  return barSet("bench-set-lying-triceps-extension", { incline: 0, grip: 0.4, load: 5 }, [0.66, -0.5], [0.31, -0.8], (n) => SIDES.flatMap((side) => [
    bodySeen.leans(`${side}UpperArm`, `${side}LowerArm`, AXES.up, `set/bottom${n}`, { most: 22 }), bodySeen.leans(`${side}UpperArm`, `${side}LowerArm`, AXES.up, `set/top${n}`, { most: 22 }), bodySeen.bent(`${side}LowerArm`, `set/bottom${n}`, 85, 135),
    bodySeen.past(weightHeld.gripAt(side), "forehead", AXES.up, `set/bottom${n}`, { least: limbs.metre(0.01), most: limbs.metre(0.25) }),
  ]), SIDES.map((side) => partOver(`${side}LowerArm`, { y: 0.38, z: -0.51 })));
}

/** A dumbbell in each hand from beside the chest to straight upright arms. */
function dumbbellPress(incline: number): IStagedCase {
  // Upright in the world, seen from a chest that lies back.
  const upright: IAutoMovieVector3 = inclined(AXES.ahead, AXES.up, incline);
  const toFeet: IAutoMovieVector3 = inclined(AXES.down, AXES.ahead, incline);
  const top: handAt.IPlace = { out: limbs.metre(0.18), up: limbs.metre(0.2 + 0.56 * upright.y), ahead: limbs.metre(0.56 * upright.z), fingers: upright, palm: toFeet };
  const low: handAt.IPlace = { out: limbs.metre(0.44), up: limbs.metre(0.12 + 0.2 * upright.y), ahead: limbs.metre(0.2 * upright.z), fingers: upright, palm: toFeet };
  return pairSet(`bench-set-dumbbell-press-${incline}`, incline, top, low, (n) => SIDES.flatMap((side) => [
    bodySeen.leans(`${side}UpperArm`, `${side}Hand`, AXES.up, `set/top${n}`, { most: 22 }), bodySeen.bent(`${side}LowerArm`, `set/top${n}`, -2, 25), ...[`set/top${n}`, `set/bottom${n}`].map((when) => bodySeen.leans(`${side}LowerArm`, `${side}Hand`, AXES.up, when, { most: 25 })),
    bodySeen.past(`${side}Palm`, "sternum", AXES[side], `set/bottom${n}`, { least: limbs.metre(0.12) }), bodySeen.moved(`${side}Palm`, `set/bottom${n}`, `set/top${n}`, { least: limbs.metre(0.3) }, AXES.up),
  ]));
}

/** Nearly straight arms open to the sides until they are level, and close over the chest. */
function chestFly(): IStagedCase {
  const top: handAt.IPlace = { out: limbs.metre(0.14), up: limbs.metre(0.2), ahead: limbs.metre(0.54), fingers: AXES.ahead, palm: handAt.INWARD };
  const low: handAt.IPlace = { out: limbs.metre(0.74), up: limbs.metre(0.18), ahead: limbs.metre(0.04), fingers: handAt.OUTWARD, palm: AXES.ahead };
  return pairSet("bench-set-chest-fly", 0, top, low, (n) => [
    bodySeen.apart("leftPalm", "rightPalm", `set/top${n}`, { most: limbs.metre(0.45) }), bodySeen.apart("leftPalm", "rightPalm", `set/bottom${n}`, { least: limbs.metre(1.1) }),
    ...SIDES.flatMap((side) => [bodySeen.bent(`${side}LowerArm`, `set/top${n}`, -2, 40), bodySeen.bent(`${side}LowerArm`, `set/bottom${n}`, -2, 40), bodySeen.past(`${side}Hand`, `${side}UpperArm`, AXES.up, `set/bottom${n}`, { least: limbs.metre(-0.18), most: limbs.metre(0.18) })]),
  ]);
}

/** With one hand and one knee on the bench and a level trunk, the other hand draws a dumbbell to the side of the trunk. */
function supportedRow(side: AutoMovieBodySide): IStagedCase {
  const [o, other]: readonly [number, AutoMovieBodySide] = side === "left" ? [1, "right"] : [-1, "left"];
  const hanging: handAt.IPlace = { out: limbs.metre(0.2), up: limbs.metre(0.2), ahead: limbs.metre(0.55), fingers: AXES.ahead, palm: handAt.INWARD };
  const body = { hips: limbs.metres({ x: -0.08 * o, y: -0.05, z: 0.05 }), chest: limbs.metres({ x: -0.08 * o, z: 0.35 }), arms: HANGING } as const;
  const held = (place: handAt.IPlace): setCase.IPose => ({ ...body, hands: { [side]: { fingers: weightHeld.FINGERS_ROUND, at: place }, [other]: { fingers: FINGERS.flat } }, feet: [floorWay.chestUp(limbs.metre(0.92))] });
  const [low, high]: readonly [setCase.IPose, setCase.IPose] = [held(hanging), held({ ...hanging, up: limbs.metre(-0.02), ahead: limbs.metre(0.2) })];
  return setCase(`bench-set-supported-row-${side}`, {
    positions: [
      { hips: limbs.metres({ x: 0.04 * o, y: -0.05, z: -0.1 }), chest: limbs.metres({ x: -0.05 * o, z: 0.2 }), arms: HANGING, hands: { [side]: { fingers: weightHeld.FINGERS_ROUND, at: hanging }, [other]: { fingers: FINGERS.flat } }, name: "props", arrives: 0.8 },
      { ...low, feet: [floorWay.chestUp(limbs.metre(0.92)), footRaised(other, { y: 0.45, z: -0.12 })], name: "lifts", arrives: 0.5 }, { ...low, name: "ready", arrives: 0.5 },
      ...setCase.TWICE.flatMap((n) => [{ ...high, name: `top${n}`, arrives: TEMPO.up }, { ...high, name: `held${n}`, arrives: TEMPO.pause }, { ...low, name: `bottom${n}`, arrives: TEMPO.down }, { ...low, name: `rest${n}`, arrives: TEMPO.stop }]),
    ],
    contacts: [
      ...FOOT_PARTS.flatMap((part) => [footing(`${side}${part}`, {}, { from: "begin", to: null, sets: null }), footing(`${other}${part}`, {}, { from: "begin", to: "props", sets: null })]),
      floorWay.palm(other, { x: -0.02, z: 0.17 }, { from: "props", to: null, sets: "still" }, onPart("bench", "top")),
      { a: shifted(onPart("bench", "top"), { x: 0.1 * o, z: -0.38 }), b: onPart("a", `${other}Knee`), hold: { ...tilted(40), x: ZERO, y: ZERO, z: ZERO }, from: "ready", to: null, sets: null },
      // The lower leg lies along the pad behind the knee.
      { a: onPart("bench", "top"), b: onPart("a", `${other}Shin`), hold: { ...tilted(40), ...ON_FACE }, from: "ready", to: null, sets: null },
    ],
    balanced: [{ bodies: ["a", side], from: "begin", to: "props" }], fingers: FINGERS.eased,
    beside: () => [
      placeModel({ declaration: partModel("bench", AutoMovieArchetypeBench.part({ length: 1.25, width: 0.3, height: 0.43, massKg: 30, pad: 0.05, leg: 0.03, inset: 0.15, seat: 0.3 })), at: { x: -0.28 * o, y: 0, z: 0.45 }, fixed: true }),
      weightHeld.dumbbell(side, 8),
    ],
    also: [
      weightHeld.inHand(side),
      ...setCase.TWICE.flatMap((n) => [
        ...[`set/top${n}`, `set/bottom${n}`].map((when) => bodySeen.leans("hips", "neck", AXES.up, when, { least: 70, most: 105 })), bodySeen.leans(`${side}Hand`, `${side}UpperArm`, AXES.up, `set/bottom${n}`, { most: 22 }), bodySeen.bent(`${side}LowerArm`, `set/bottom${n}`, -2, 20),
        bodySeen.past(`${side}LowerArm`, `${side}UpperArm`, AXES.up, `set/top${n}`, { least: limbs.metre(-0.08), most: limbs.metre(0.25) }), bodySeen.moved(`${side}Palm`, `set/bottom${n}`, `set/top${n}`, { least: limbs.metre(0.25) }, AXES.up), bodySeen.moved(`${side}UpperArm`, `set/bottom${n}`, `set/top${n}`, { most: limbs.metre(0.08) }),
      ]),
    ],
  });
}

/** With the upper back on the edge of a bench across the way, the hips go up until thighs and trunk are level. */
function hipThrust(): IStagedCase {
  const down: floorWay.IWay = floorWay.seated();
  // The chest goes to the bench, and the hips so far from the ground and from its pad as the body is long.
  const low: setCase.IPose = { hips: limbs.metres({ y: -0.8, z: -0.5 }), chest: { z: -0.7 }, arms: HANGING, feet: [floorWay.chestUp(0.37)] };
  const high: setCase.IPose = { hips: limbs.metres({ y: -0.42, z: -0.5 }), chest: { z: -0.81 }, arms: HANGING, feet: [floorWay.chestUp(0.53)] };
  const back = (span: Pick<IContact, "from" | "to" | "sets">): IContact => ({ a: onPart("bench", "top"), b: onPart("a", "upperBack"), hold: { ...tilted(70), x: KEPT, y: ZERO, z: KEPT }, ...span });
  return setCase("bench-hip-thrust", {
    positions: [...down.positions, { ...low, name: "leans", arrives: 0.6 }, ...setCase.TWICE.flatMap((n) => [{ ...high, name: `thrust${n}`, arrives: 1 }, { ...high, name: `held${n}`, arrives: 0.3 }, { ...low, name: `lower${n}`, arrives: 1 }])],
    contacts: [...down.contacts, down.on("seat", "leans"), ...FEET.map((part) => down.on(part, null)), back({ from: "leans", to: null, sets: "seated" })], balanced: down.balanced,
    beside: () => [placeModel({ declaration: partModel("bench", AutoMovieArchetypeBench.part({ length: 1.25, width: 0.3, height: 0.42, massKg: 30, pad: 0.05, leg: 0.03, inset: 0.15, seat: 0.3 })), at: { x: 0, y: 0, z: -0.96 }, facing: -90, fixed: true })],
    also: setCase.TWICE.flatMap((n) => [
      bodySeen.moved("hips", `set/lower${n}`, `set/thrust${n}`, { least: limbs.metre(0.2) }, AXES.up), bodySeen.past("hips", "neck", AXES.up, `set/thrust${n}`, { least: limbs.metre(-0.12), most: limbs.metre(0.06) }), ...SIDES.map((side) => bodySeen.bent(`${side}LowerLeg`, `set/thrust${n}`, 70, 120)),
    ]),
  });
}

/** Two repetitions of one weight in both hands, from over the shoulders down to a place and back. */
function barSet(name: string, bench: ILain, top: IPlace, low: IPlace, also: (n: number) => setCase.ISeen, arms: NonNullable<IPosition["feet"]> = []): IStagedCase {
  const { positions, ...set } = lain(bench);
  const at = (place: IPlace): setCase.IPose => ({ ...lying(bench.incline ?? 0), hands: onSides.round((bench.shaft ?? weightHeld.SHAFT) / 2), feet: [chestOn(bench.incline ?? 0), barOver(bench.grip!, place), ...arms] });
  return setCase(name, { ...set, positions: [...positions, ...repeated(at(top), at(low))], also: [...(set.also ?? []), ...lies(bench.incline ?? 0), ...setCase.TWICE.flatMap(also)] });
}

/** Two repetitions of a dumbbell in each hand. */
function pairSet(name: string, incline: number, top: handAt.IPlace, low: handAt.IPlace, also: (n: number) => setCase.ISeen): IStagedCase {
  const { positions, ...set } = lain({ incline });
  const at = (place: handAt.IPlace): setCase.IPose => ({ ...lying(incline), hands: onSides({ fingers: weightHeld.FINGERS_ROUND, at: place }), feet: [chestOn(incline)] });
  return setCase(name, { ...set, positions: [...positions, ...repeated(at(top), at(low))], also: [...(set.also ?? []), ...lies(incline), ...setCase.TWICE.flatMap(also)] });
}

function repeated(top: setCase.IPose, low: setCase.IPose): readonly IPosition[] {
  return [
    { ...top, name: "ready", arrives: 1 },
    ...setCase.TWICE.flatMap((n) => [{ ...low, name: `bottom${n}`, arrives: TEMPO.down }, { ...low, name: `held${n}`, arrives: TEMPO.stop }, { ...top, name: `top${n}`, arrives: TEMPO.up }, { ...top, name: `rest${n}`, arrives: TEMPO.pause }]),
  ];
}

/** On what the person lies, and what they hold. */
interface ILain {
  /** Degrees by which the back pad is raised, or `null` for a flat bench in one piece. */
  readonly incline: number | null;

  /** Metres between both hands on a bar. Absent, a dumbbell in each hand. */
  readonly grip?: number;

  /** Kilograms on each side of the bar. */
  readonly load?: number;

  /** Metres across the bar. That of the men's bar when absent. */
  readonly shaft?: number;
}

/** From standing over the weight to lying on the bench with it. */
function lain({ incline, grip, load, shaft = weightHeld.SHAFT }: ILain): Omit<setCase.ISet, "fingers"> {
  const hands = grip === undefined ? onSides({ fingers: weightHeld.FINGERS_ROUND }) : onSides.round(shaft / 2);
  const lap: setCase.IPose = grip === undefined ? { ...SITS, arms: [60, 60], hands } : { ...SITS, arms: HANGING, hands, feet: [barOver(grip, [0.22, 0.22])] };
  const onChest = grip === undefined ? [] : [barOver(grip, [chestOf(incline ?? 0) + 0.16, -0.3])];
  const pad = (part: string, span: Pick<IContact, "from" | "to" | "sets">): IContact => ({
    a: onPart("bench", part === "seat" ? "seat" : "top"), b: onPart("a", part), hold: { ...tilted(50), x: { type: "kept", at: at(`set/${span.from}`) }, y: ZERO, z: { type: "kept", at: at(`set/${span.from}`) } }, ...span,
  });
  return {
    positions: [
      ...(grip === undefined ? [] : [
        { ...BENT, hands: onSides.EASED, name: "bends", arrives: 1.1 }, { ...BENT, hands, feet: [weightHeld.barAt(grip, weightHeld.DISC, AHEAD)], name: "grips", arrives: 0.4 }, { ...setCase.STANDS, hands, feet: [weightHeld.barAt(grip, limbs.metre(0.86), limbs.metre(0.14))], name: "stands", arrives: 1.1 },
      ]),
      { ...lap, name: "sits", arrives: 1.1 }, { ...lying(incline ?? 0), hands, feet: [chestOn(incline ?? 0), ...onChest], name: "lies", arrives: 1.1 },
    ],
    contacts: [
      ...SIDES.flatMap((side) => FOOT_PARTS.map((part) => footing(`${side}${part}`, {}, { from: "begin", to: null, sets: null }))),
      pad("seat", { from: "sits", to: null, sets: grip === undefined ? "still" : "stands" }), pad("lowerBack", { from: "lies", to: null, sets: "sits" }), pad("upperBack", { from: "lies", to: null, sets: "sits" }),
      ...(grip === undefined ? [] : SIDES.map((side) => weightHeld.onBarbell(side, { from: "bends", to: null, sets: "still" }, undefined, shaft))),
    ],
    balanced: [{ bodies: ["a", ...(grip === undefined ? SIDES : [])], from: "begin", to: grip === undefined ? "still" : "grips" }],
    beside: () => [incline === null ? flat() : adjustable(incline), ...(grip === undefined ? SIDES.map((side) => weightHeld.dumbbell(side, 6)) : [weightHeld.barbell(grip, AHEAD, weightHeld.DISC, load, shaft)])],
    also: [
      ...(grip === undefined ? SIDES.map(weightHeld.inHand) : []),
      ...(incline === null ? [] : [AutoMovieMotionPosture.show({ id: "bench stands", location: here(), from: STAGE_START, bends: [{ coordinate: { body: "bench", of: "backAngle" }, value: incline }], arrives: 0, lasts: null })]),
    ],
  };
}

/** The trunk on a back pad that is raised by some degrees. */
function lying(incline: number): Pick<IPosition, "over" | "hips" | "chest" | "arms"> {
  return { ...SITS, chest: limbs.metres({ z: incline === 45 ? -0.3 : -0.31 }), arms: HANGING };
}

/** Metres from the level of the seat to the chest on such a pad: along it from the hinge, and half a trunk over it. */
function chestOf(incline: number): number {
  return incline === 45 ? 0.195 : incline === 30 ? 0.155 : 0.11;
}

/** The chest at its height on such a pad. */
function chestOn(incline: number): IAutoMovieMotionPlacing {
  return partOver("chest", { y: chestOf(incline) });
}

/** A part of the body so far up and ahead of the front end of the pad. */
function partOver(part: string, place: Pick<sized.IPlace, "y" | "z">): IAutoMovieMotionPlacing {
  return { ...floorWay.raised(part, limbs.metres(place)), in: shifted(GROUND_TOP, BENCH) };
}

/** The bar so far up and ahead of the front end of the pad. */
function barOver(grip: number, [y, z]: IPlace): IAutoMovieMotionPlacing {
  return { ...weightHeld.barAt(grip, limbs.metre(y), limbs.metre(z)), in: shifted({ type: "world" }, BENCH) };
}

/** The trunk lies as the pad does. */
function lies(incline: number): setCase.ISeen {
  return setCase.TWICE.flatMap((n) => [`set/top${n}`, `set/bottom${n}`]).map((when) => bodySeen.leans("hips", "neck", AXES.up, when, { least: 72 - incline, most: 105 - incline }));
}

function adjustable(incline: number): IPlacedModel {
  return withJoints(placeModel({
    declaration: partModel("bench", AutoMovieArchetypeBench.part({
      back: 0.9, seat: 0.3, gap: 0.03, width: 0.3, height: PAD, incline: 85, decline: 0, tilt: 30, pad: 0.05, axle: 0.02, tube: 0.07, backInset: 0.08, seatInset: 0.15,
      front: 0.33, rear: 0.9, frontFoot: 0.19, rearFoot: 0.6, massKg: 45, padKg: 9,
    })), at: { x: 0, y: 0, z: SEAT - 0.165 }, fixed: true,
  }), [{ of: "backAngle", value: incline }]);
}

function flat(): IPlacedModel {
  return placeModel({ declaration: partModel("bench", AutoMovieArchetypeBench.part({ length: 1.25, width: 0.3, height: PAD, massKg: 30, pad: 0.05, leg: 0.03, inset: 0.15, seat: 0.3 })), at: { x: 0, y: 0, z: SEAT - 0.45 }, fixed: true });
}

const TEMPO = { down: 1.4, stop: 0.3, up: 1.1, pause: 0.4 } as const;

/** Metres from the ground to the top of a bench that somebody lies on, and back from the feet to where they sit on it. */
const PAD: number = 0.44;
const SEAT: number = -0.42;
const BENCH = { y: PAD, z: SEAT } as const;

/** The hips on the seat, half as high over it as they are thick. */
const SITS = { over: BENCH, hips: limbs.metres({ y: 0.11 - limbs.HIPS }) } as const;

/** Metres ahead to the bar on the ground. */
const AHEAD: number = 0.12;

const KEPT = { type: "kept", at: at("set/leans") } as const;

/** Bent down to the bar with a long back. */
const BENT: setCase.IPose = { hips: limbs.metres({ y: -0.38, z: -0.33 }), chest: limbs.metres({ z: -0.07 }), arms: HANGING };
