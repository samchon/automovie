import { AutoMovieArchetypeKettlebell } from "@automovie/archetypes";
import type { AutoMovieBodySide } from "@automovie/interface";

import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import type { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { outOf } from "../../../internal/whole-body/outOf";
import { AXES } from "./AXES";
import { GROUND_TOP } from "./GROUND_TOP";
import type { IStagedCase } from "./IStagedCase";
import { barGrip } from "./barGrip";
import { barLift } from "./barLift";
import { barShape } from "./barShape";
import { bodySeen } from "./bodySeen";
import { floorWay } from "./floorWay";
import { limbs } from "./limbs";
import { onSides } from "./onSides";
import { partModel } from "./partModel";
import { setCase } from "./setCase";
import { stanceWay } from "./stanceWay";
import { weightHeld } from "./weightHeld";
import { HANGING } from "../../../internal/whole-body/HANGING";

type IContact = AutoMovieMotionPassage.ICourse.IContact;
type IPosition = setCase.IPosition;
type IPlace = readonly [y: number, z: number];

/**
 * Exercises with one weight in both hands, a barbell or a kettlebell, that the person lifts from
 * the ground first. Moment `effort<n>` is the effort of repetition `n`, counted from 1, and
 * `back<n>` the end of the way back.
 *
 * All metres, degrees and seconds are chosen. Those of the body grow with whoever acts. A bar is
 * stated by its height and its distance ahead of where the feet stand.
 */
export function barSetCases(): readonly IStagedCase[] {
  return [
    ...Object.entries(SETS).map(([kind, set]) => barSet(kind, set)),
    // A thinner and a thicker bar lie on the same back.
    barSet("backSquat-thin-bar", { ...SETS.backSquat!, shaft: 0.025 }), barSet("backSquat-thick-bar", { ...SETS.backSquat!, shaft: 0.05 }),
    ...["powerClean", "snatch"].flatMap((kind) => [fromGround(kind, true), fromGround(kind, false)]), kettlebellSwing(), gobletSquat(),
  ];
}

/** A set with a barbell. */
interface ISet {
  readonly begins: barLift.Begin;

  /** Seconds to the effort, held in it and back. */
  readonly tempo: readonly [number, number, number];

  /** The body and the bar at both ends. */
  readonly start: readonly [setCase.IPose, IPlace];
  readonly effort: readonly [setCase.IPose, IPlace];

  /** Metres between both hands, and degrees by which they are turned on the bar. */
  readonly grip?: number;
  readonly turn?: number;

  /** Metres across the bar. That of the men's bar when absent. */
  readonly shaft?: number;

  /** What is seen of a repetition beside what the bar does. */
  readonly shows: (effort: string) => setCase.ISeen;
}

function barSet(kind: string, { begins, tempo: [out, stop, back], start, effort, grip = barLift.GRIP, turn, shaft, shows }: ISet): IStagedCase {
  const at = ([pose, place]: readonly [setCase.IPose, IPlace]): setCase.IPose => ({ ...pose, feet: [...(pose.feet ?? []), ...(begins === "back" ? [] : [weightHeld.barAt(grip, limbs.metre(place[0]), limbs.metre(place[1]))])] });
  // On the back it goes where the back goes.
  const [first, last] = [at(start), at(effort)];
  const rises: number = effort[1][0] - start[1][0];
  return barLift(`exercise-bar-${kind}`, begins, [
    { ...first, name: "starts", arrives: 0.8 },
    ...setCase.TWICE.flatMap((n) => [{ ...last, name: `effort${n}`, arrives: out }, { ...last, name: `held${n}`, arrives: stop }, { ...first, name: `back${n}`, arrives: back }, { ...first, name: `rest${n}`, arrives: 0.3 }]),
  ], {
    grip, turn, shaft, also: setCase.TWICE.flatMap((n) => [
      bodySeen.past(weightHeld.gripAt("left"), weightHeld.gripAt("right"), AXES.up, [`set/effort${n}`, `set/back${n}`], { least: -0.02, most: 0.02 }),
      bodySeen.moved(weightHeld.gripAt("left"), n === 1 ? "set/starts" : "set/rest1", `set/effort${n}`, rises > 0 ? { least: limbs.metre(0.8 * rises) } : { most: limbs.metre(0.8 * rises) }, AXES.up), ...shows(`set/effort${n}`),
    ]),
  });
}

/** From the ground to the shoulders or over the head in one pull, and back down, with the bar or with empty hands. */
function fromGround(kind: string, loaded: boolean): IStagedCase {
  const snatch: boolean = kind === "snatch";
  const grip: number = snatch ? 0.9 : barLift.GRIP;
  // Empty hands go where the bar would be, and turn as they would on it.
  const at = (high: number, far: number, from: Pick<setCase.IPose, "hips" | "chest">): setCase.IPose => {
    // The discs on the ground are as high for everybody.
    const [y, z] = high === weightHeld.DISC ? [high, far] : [limbs.metre(high), limbs.metre(far)];
    return {
    ...from, arms: HANGING,
    ...(loaded ? { feet: [weightHeld.barAt(grip, y, z)] }
      : { hands: onSides({ fingers: FINGERS[barShape(weightHeld.SHAFT / 2)], at: { from: "world", out: grip / 2, up: y, ahead: z, ...(high > 1.3 ? { fingers: AXES.up, palm: AXES.ahead } : { fingers: AXES.down, palm: AXES.back }) } }) }),
    };
  };
  const low: setCase.IPose = at(weightHeld.DISC, barLift.AHEAD, { hips: limbs.metres({ y: snatch ? -0.45 : -0.38, z: snatch ? -0.35 : -0.33 }), chest: limbs.metres({ z: -0.07 }) });
  const caught: setCase.IPose = snatch ? at(1.4, 0, { hips: limbs.metres({ y: -0.47, z: -0.31 }), chest: limbs.metres({ z: -0.13 }) }) : at(1.13, 0.17, { hips: limbs.metres({ y: -0.25, z: -0.18 }), chest: limbs.metres({ z: -0.07 }) });
  const top: setCase.IPose = snatch ? at(1.95, 0.01, { hips: {} }) : at(barLift.SHOULDERS, 0.15, { hips: {}, chest: limbs.metres({ z: -0.02 }) });
  const thighs: setCase.IPose = at(0.86, 0.14, { hips: {} });
  const moves: readonly IPosition[] = [
    ...(loaded ? [] : [{ ...low, name: "bends", arrives: 1.2 }]), { ...low, name: "ready", arrives: 0.3 }, { ...at(0.52, 0.11, { hips: limbs.metres({ y: -0.25, z: -0.27 }), chest: limbs.metres({ z: 0.01 }) }), name: "pulled", arrives: 0.55 },
    { ...at(0.85, 0.13, { hips: limbs.metres({ y: -0.1, z: -0.05 }), chest: limbs.metres({ z: 0.02 }) }), name: "power", arrives: 0.3 }, { ...at(snatch ? 1.25 : 1.12, 0.16, { hips: limbs.metres({ y: 0.05, z: 0.03 }) }), name: "extended", arrives: 0.15 },
    { ...at(snatch ? 1.7 : 1.3, snatch ? 0.05 : 0.17, { hips: limbs.metres({ y: -0.08, z: -0.06 }) }), name: "received", arrives: 0.18 }, { ...caught, name: "caught", arrives: 0.32 }, { ...top, name: "top", arrives: 0.9 }, { ...top, name: "held", arrives: 0.6 },
    { ...thighs, name: "lowered", arrives: 0.9 }, { ...low, name: "bottom", arrives: 0.9 }, { ...low, name: "rest", arrives: 0.3 },
  ];
  // The feet fly for a moment and land a little wider.
  const feet: readonly IContact[] = SIDES.flatMap((side) => [
    ...FOOT_PARTS.map((part): IContact => stanceWay.stays(`${side}${part}`, { from: "begin", to: part === "Heel" ? "power" : "extended", sets: null })),
    stanceWay.placed(side, { x: 0.05 * outOf(side) }, { from: "received", to: null, sets: null }),
  ]);
  const hand = (side: AutoMovieBodySide): bodySeen.IPart => (loaded ? weightHeld.gripAt(side) : `${side}Palm`);
  const also: setCase.ISeen = SIDES.flatMap((side) => [
    bodySeen.past(hand(side), `${side}LowerLeg`, AXES.up, "set/ready", { least: limbs.metre(-0.5), most: limbs.metre(-0.1) }), bodySeen.past(hand(side), `${side}UpperLeg`, AXES.up, "set/power", { least: limbs.metre(-0.4), most: limbs.metre(0.1) }),
    ...(snatch ? ["set/caught", "set/top"].flatMap((when) => [bodySeen.past(hand(side), "crown", AXES.up, when, { least: limbs.metre(0.1) }), bodySeen.bent(`${side}LowerArm`, when, -2, 25)]) : ["set/caught", "set/top"].map((when) => bodySeen.past(hand(side), `${side}UpperArm`, AXES.up, when, { least: limbs.metre(-0.18), most: limbs.metre(0.15) }))),
    bodySeen.moved(`${side}Heel`, "set/ready", "set/extended", { least: limbs.metre(0.03) }, AXES.up), bodySeen.bent(`${side}LowerLeg`, "set/extended", -2, 20),
  ]);
  const seconds = [...also, bodySeen.moved("hips", "set/caught", "set/top", snatch ? { least: limbs.metre(0.25) } : { least: limbs.metre(0.03), most: limbs.metre(0.3) }, AXES.up)];
  if (loaded) return barLift(`exercise-bar-${kind}`, null, moves, { grip, feet, balanced: [{ bodies: ["a"], from: "begin", to: "grips" }, { bodies: ["a", "bar"], from: "grips", to: "power" }, { bodies: ["a", "bar"], from: "caught", to: null }], also: seconds });
  return setCase(`exercise-row-${kind}`, { positions: [...moves, { name: "stood", arrives: 1, ...setCase.STANDS }], contacts: feet, balanced: [{ bodies: ["a"], from: "begin", to: "power" }, { bodies: ["a"], from: "caught", to: null }], also: seconds });
}

/** Both hands on the handle of the bell, from between the thighs up to the height of the chest. */
function kettlebellSwing(): IStagedCase {
  const way = stanceWay.into({ left: { x: 0.14 }, right: { x: -0.14 }, pose: setCase.STANDS });
  const behind: setCase.IPose = { ...at(0.55, -0.1), hips: limbs.metres({ y: -0.12, z: -0.25 }), chest: limbs.metres({ z: 0.02 }) };
  const level: setCase.IPose = { ...at(1.4, 0.56), hips: {} };
  function at(y: number, z: number): setCase.IPose {
    return { hips: null, arms: HANGING, hands: onSides.round(HANDLE / 2), feet: [bellAt(y, z)] };
  }
  return bell("exercise-bell-kettlebellSwing", { way, handles: ["leftGrip", "rightGrip"], high: at(0.86, 0.12) }, [
    { ...behind, name: "starts", arrives: 0.7 }, ...setCase.TWICE.flatMap((n) => [{ ...level, name: `effort${n}`, arrives: 0.7 }, { ...behind, name: `back${n}`, arrives: 0.7 }]), { ...at(0.86, 0.12), hips: {}, name: "stood", arrives: 0.8 },
  ], setCase.TWICE.flatMap((n) => [
    bodySeen.moved("hips", n === 1 ? "set/starts" : "set/back1", `set/effort${n}`, { least: limbs.metre(0.05) }, AXES.up),
    ...SIDES.flatMap((side) => [
      bodySeen.past(`${side}Knee`, `${side}Palm`, AXES.ahead, `set/back${n}`, { least: 0 }), bodySeen.past(`${side}Palm`, "sternum", AXES.up, `set/effort${n}`, { least: limbs.metre(-0.15) }), bodySeen.bent(`${side}LowerArm`, `set/effort${n}`, -2, 20), bodySeen.moved(`${side}Palm`, `set/effort${n}`, `set/back${n}`, { most: limbs.metre(-0.4) }, AXES.up),
    ]),
  ]));
}

/** Both hands on the horns of the bell, which stays before the chest. */
function gobletSquat(): IStagedCase {
  const cup = (y: number, z: number): Pick<setCase.IPose, "arms" | "hands" | "feet"> => ({ arms: HANGING, hands: onSides.round(HANDLE / 2), feet: [bellAt(y, z)] });
  const way = stanceWay.into({ pose: setCase.STANDS });
  const [first, last]: readonly [setCase.IPose, setCase.IPose] = [{ hips: {}, ...cup(1.3, 0.24) }, { ...barLift.SQUAT, ...cup(0.86, 0.12) }];
  return bell("exercise-bell-gobletSquat", { way, handles: ["leftHornGrip", "rightHornGrip"], high: first }, [
    { ...first, name: "starts", arrives: 0.8 }, ...setCase.TWICE.flatMap((n) => [{ ...last, name: `effort${n}`, arrives: 1.5 }, { ...last, name: `held${n}`, arrives: 0.2 }, { ...first, name: `back${n}`, arrives: 1.2 }, { ...first, name: `rest${n}`, arrives: 0.3 }]),
  ], setCase.TWICE.flatMap((n) => [...level(`set/effort${n}`), bodySeen.apart("leftPalm", "rightPalm", `set/effort${n}`, { most: limbs.metre(0.35) }), ...SIDES.map((side) => bodySeen.apart(`${side}Palm`, "sternum", `set/effort${n}`, { most: limbs.metre(0.35) }))]));
}

/** Bends down to a kettlebell between the feet, takes it with both hands, stands up with it and does an exercise. */
function bell(name: string, { way, handles, high }: { readonly way: stanceWay.IWay; readonly handles: readonly [string, string]; readonly high: setCase.IPose }, moves: readonly IPosition[], also: setCase.ISeen): IStagedCase {
  const down: Pick<setCase.IPose, "hips" | "chest" | "arms"> = { hips: limbs.metres({ y: -0.42, z: -0.33 }), chest: limbs.metres({ z: -0.05 }), arms: HANGING };
  return setCase(name, {
    positions: [
      ...way.positions, { ...down, hands: onSides.EASED, name: "bends", arrives: 1.1 }, { ...down, hands: onSides.round(HANDLE / 2), name: "grips", arrives: 0.4 },
      { ...high, hips: {}, name: "lifted", arrives: 1.1 }, ...moves,
    ],
    contacts: [
      ...way.contacts, ...way.on(null),
      // The thumbs are over the other fingers on the horns.
      ...SIDES.map((side, index) => barGrip.touch(side, { on: onPart("weight", handles[index]!), radius: HANDLE / 2, turn: handles[0] === "leftHornGrip" && side === "right" ? 180 : 0 }, { from: "bends", to: null, sets: "stance" })),
    ],
    balanced: [...(way.balanced ?? []), { bodies: ["a"], from: "stance", to: "grips" }, { bodies: ["a", "weight"], from: "grips", to: null }],
    // The horns rise from the body, so it is wider than the handle with room for both hands.
    beside: () => [placeModel({ declaration: partModel("weight", AutoMovieArchetypeKettlebell.part({ diameter: 0.24, window: 0.2, handleDiameter: HANDLE })), at: { x: 0, y: 0, z: 0.1 } })],
    also,
  });
}

function bellAt(y: number, z: number): IAutoMovieMotionPlacing {
  return { frame: onPart("weight", "grip"), in: { type: "world" }, place: limbs.metres({ x: 0, y, z }), spread: { distance: 0.04, angle: 20 } };
}

function level(when: string): setCase.ISeen {
  return SIDES.map((side) => bodySeen.past(`${side}UpperLeg`, `${side}LowerLeg`, AXES.up, when, { least: limbs.metre(-0.12), most: limbs.metre(0.1) }));
}

function hinged(when: string): setCase.ISeen {
  return [bodySeen.past("neck", "hips", AXES.ahead, when, { least: limbs.metre(0.3) }), ...SIDES.map((side) => bodySeen.bent(`${side}LowerLeg`, when, 5, 35))];
}

const HANDLE: number = 0.034;

const SQUATS: setCase.IPose = { ...barLift.SQUAT, arms: HANGING };

/** The trunk 60 degrees over nearly straight legs. */
const HINGE: setCase.IPose = { hips: limbs.metres({ y: -0.045, z: -0.2 }), chest: limbs.metres({ z: 0.07 }), arms: HANGING };
const ROWS: setCase.IPose = { ...HINGE, chest: limbs.metres({ z: 0.05 }) };

const SETS: Readonly<Record<string, ISet>> = {
  backSquat: { begins: "back", grip: 0.8, tempo: [1.5, 0.2, 1.2], start: [setCase.STANDS, barLift.YOKE], effort: [SQUATS, [0.91, -0.1]], shows: level },
  bentOverRow: {
    begins: "thighs", tempo: [0.9, 0.2, 1.1], start: [ROWS, [0.62, 0.2]], effort: [ROWS, [0.93, 0.08]],
    shows: (when) => SIDES.map((side) => bodySeen.past(`${side}Elbow`, "lowerBack", AXES.up, when, { least: limbs.metre(-0.05) })),
  },
  curl: {
    begins: "thighs", turn: 180, tempo: [1, 0.2, 1.2], start: [setCase.STANDS, [0.86, 0.14]], effort: [setCase.STANDS, [1.37, 0.23]],
    shows: (when) => SIDES.map((side) => bodySeen.past(`${side}UpperArm`, `${side}LowerArm`, AXES.up, when, { least: limbs.metre(0.2) })),
  },
  deadlift: {
    begins: "thighs", tempo: [1.4, 0.2, 1.4], start: [setCase.STANDS, [0.86, 0.14]], effort: [{ hips: barLift.FLOOR.hips, chest: barLift.FLOOR.chest, arms: HANGING }, [weightHeld.DISC, barLift.AHEAD]],
    shows: (when) => SIDES.flatMap((side) => [bodySeen.past(weightHeld.gripAt(side), GROUND_TOP, AXES.up, when, { least: weightHeld.DISC - 0.03, most: weightHeld.DISC + 0.03 }), bodySeen.bent(`${side}LowerArm`, when, -2, 15)]),
  },
  frontRaise: {
    begins: "thighs", tempo: [1, 0.2, 1.2], start: [setCase.STANDS, [0.86, 0.14]], effort: [setCase.STANDS, [1.42, 0.54]],
    shows: (when) => SIDES.flatMap((side) => [bodySeen.past(weightHeld.gripAt(side), `${side}UpperArm`, AXES.up, when, { least: limbs.metre(-0.12), most: limbs.metre(0.12) }), bodySeen.bent(`${side}LowerArm`, when, -2, 25)]),
  },
  frontSquat: { begins: "shoulders", tempo: [1.5, 0.2, 1.2], start: [{ ...setCase.STANDS, chest: limbs.metres({ z: -0.02 }) }, [barLift.SHOULDERS, 0.15]], effort: [SQUATS, [0.84, 0.14]], shows: (when) => [...level(when), ...SIDES.map((side) => bodySeen.past(`${side}LowerArm`, `${side}UpperArm`, AXES.ahead, when, { least: limbs.metre(0.05) }))] },
  goodMorning: { begins: "back", grip: 0.8, tempo: [1.5, 0.2, 1.3], start: [setCase.STANDS, barLift.YOKE], effort: [HINGE, [1.22, 0.16]], shows: hinged },
  overheadPress: {
    begins: "shoulders", tempo: [1, 0.2, 1.2], start: [{ ...setCase.STANDS, chest: limbs.metres({ z: -0.02 }) }, [barLift.SHOULDERS, 0.15]], effort: [{ hips: {}, arms: setCase.REACHED }, [barLift.OVERHEAD, 0.01]],
    shows: (when) => SIDES.flatMap((side) => [bodySeen.past(weightHeld.gripAt(side), "crown", AXES.up, when, { least: limbs.metre(0.1) }), bodySeen.bent(`${side}LowerArm`, when, -2, 25)]),
  },
  romanianDeadlift: { begins: "thighs", tempo: [1.5, 0.2, 1.3], start: [setCase.STANDS, [0.86, 0.14]], effort: [HINGE, [0.57, 0.17]], shows: hinged },
  shrug: {
    begins: "thighs", tempo: [0.5, 0.3, 0.6], start: [setCase.STANDS, [0.86, 0.14]], effort: [{ ...setCase.STANDS, feet: SIDES.map((side) => floorWay.raised(`${side}UpperArm`, limbs.metres({ y: 1.475 }))) }, [0.9, 0.14]],
    shows: (when) => SIDES.map((side) => bodySeen.bent(`${side}LowerArm`, when, -2, 15)),
  },
  tricepsExtension: {
    begins: "overhead", grip: 0.4, tempo: [1, 0.2, 1.2], start: [{ hips: {}, arms: setCase.REACHED }, [1.63, -0.24]], effort: [{ hips: {}, arms: setCase.REACHED }, [2.0, 0.01]],
    shows: (when) => SIDES.flatMap((side) => [bodySeen.past(weightHeld.gripAt(side), "crown", AXES.up, when, { least: limbs.metre(0.1) }), bodySeen.bent(`${side}LowerArm`, when, -2, 25)]),
  },
};
