import { AutoMovieArchetypePullUpBar, AutoMovieArchetypeTree, AutoMovieArchetypeWall } from "@automovie/archetypes";
import type { AutoMovieBodySide, IAutoMovieFrameReference } from "@automovie/interface";

import { OPEN } from "../../../internal/statement/OPEN";
import { ZERO } from "../../../internal/statement/ZERO";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import type { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { outOf } from "../../../internal/whole-body/outOf";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import { barGrip } from "./barGrip";
import { bodySeen as seen } from "./bodySeen";
import { floorWay } from "./floorWay";
import { footRaised } from "./footRaised";
import { footing } from "./footing";
import { legSeen } from "./legSeen";
import { limbs } from "./limbs";
import { onSides } from "./onSides";
import { satCase } from "./satCase";
import { setCase } from "./setCase";
import { tilted } from "../../../internal/whole-body/tilted";
import { tumbleWay } from "./tumbleWay";
import { HANGING } from "../../../internal/whole-body/HANGING";

type IContact = AutoMovieMotionPassage.ICourse.IContact;
type ISpan = Pick<IContact, "from" | "to" | "sets">;
type IPose = Omit<setCase.IPosition, "name" | "arrives">;

/**
 * An edge overhead that somebody hangs from, goes along, lets go and climbs over, a knee-high wall
 * that is climbed onto, and a wall that somebody slides off.
 *
 * All metres, degrees and seconds are chosen. The hips and the chest go so far from the edge or
 * the ground that bears them as is stated for hips that stand 0.93 m high, and it grows with
 * whoever acts.
 */
export function ledgeCases(): readonly IStagedCase[] {
  return [
    hangs(), shimmies("left"), shimmies("right"), drops("climb-ledge-drop-down", PIPE), drops("climb-branch-drop", BRANCH), climbsOver("climb-ledge-mantle", "left", true), climbsOver("climb-ledge-climb-up", "right", false),
    scrambles("climb-scramble-ledge", "right"), scrambles("climb-scramble-ledge-left-knee", "left"), slidesOff(),
  ];
}

/** What the hands hold overhead, and half its thickness. */
interface IRim {
  readonly on: IAutoMovieFrameReference;
  readonly radius: number;
  readonly thing: () => IPlacedModel;
}

const FREE = { left: {}, right: {} } as const;
const REACHED = [175, 5] as const;
const EASED = onSides({ fingers: FINGERS.eased });
const GRIPPED = onSides({ fingers: FINGERS.gripped });

/** Metres to the top of the rim, ahead to its middle, and from the middle of the body to each hand. */
const HIGH: number = 2.0855;
const AHEAD: number = 0.12;
const WIDE: number = 0.3;

/** Metres from the rim down to the soles of somebody of that size who hangs from it with long arms. */
const LONG: number = 2.0355;

const PIPE: IRim = {
  on: onPart("rim", "bar"), radius: 0.0155,
  thing: () => placeModel({ declaration: AutoMovieArchetypePullUpBar.create({ location: here(), id: "rim", kind: "gym", height: HIGH - 0.0155, length: 1.15, diameter: 0.031, upright: 0.03, mass: 27.5 }), at: { x: 0, y: 0, z: AHEAD }, fixed: true }),
};

/** The lowest branch of a tree that stands to the right, across the body. */
const BRANCH: IRim = {
  on: onPart("rim", "branch1"), radius: 0.07,
  thing: () => placeModel({
    declaration: AutoMovieArchetypeTree.create({ location: here(), id: "rim", kind: "whiteOak", dbh: 0.6, branches: 2, branchHeight: HIGH - 0.07, branchGap: 0.75, branchLength: 2, branchDiameter: 0.14, divergence: 137.5, seatOut: 0.45, rupture: 57e6 }, 1),
    at: { x: -1.3, y: 0, z: AHEAD }, facing: 90, fixed: true,
  }),
};

/** Up on the toes, and long under the rim with the feet off the ground, some metres to the left. */
const TIPTOE: IPose = { hips: limbs.metres({ y: 0.05, z: 0.03 }), arms: REACHED };
function hung(x: number = 0): IPose {
  const [over, under] = [{ x, y: HIGH, z: AHEAD }, limbs.metres({ x: 0, y: -LONG, z: -0.02 })] as const;
  return { over, hips: under, arms: REACHED, hands: GRIPPED, feet: SIDES.map((side) => footRaised(side, under, over)) };
}

/** The way into the hang, which ends in the position `hang`. */
const TAKES: readonly setCase.IPosition[] = [{ ...TIPTOE, name: "reaches", arrives: 0.8, hands: EASED }, { ...TIPTOE, name: "grips", arrives: 0.3, hands: GRIPPED }, { ...hung(), name: "hang", arrives: 0.5 }];

function stood(): readonly IContact[] {
  return SIDES.flatMap((side) => [footing(`${side}Heel`, {}, { from: "begin", to: "still", sets: null }), footing(`${side}ToePads`, {}, { from: "begin", to: "grips", sets: null })]);
}

function holds(rim: IRim, side: AutoMovieBodySide, span: ISpan, x: number = 0): IContact {
  return barGrip.touch(side, { on: rim.on, radius: rim.radius, x: x + WIDE * outOf(side) }, span);
}

const BALANCED: setCase.ISet["balanced"] = [{ bodies: ["a"], from: "begin", to: "reaches" }];

function hangs(): IStagedCase {
  const kept = ["set/hang", "set/held"] as const;
  return setCase("climb-ledge-hang", {
    beside: () => [PIPE.thing()], balanced: BALANCED, positions: [...TAKES, { ...hung(), name: "held", arrives: 1 }], contacts: [...stood(), ...SIDES.map((side) => holds(PIPE, side, { from: "reaches", to: null, sets: "still" }))],
    also: SIDES.flatMap((side) => [seen.past(`${side}ToePads`, onPart("ground", "top"), AXES.up, kept, { least: limbs.metre(0.01) }), seen.past(`${side}Palm`, "crown", AXES.up, kept, { least: limbs.metre(0.1) })]),
  });
}

/** One hand goes along the rim, the body after it, and the other hand after both. */
function shimmies(lead: AutoMovieBodySide): IStagedCase {
  const [other, goes] = [otherOf(lead), 0.2 * outOf(lead)] as const;
  return setCase(`climb-ledge-shimmy-${lead}`, {
    beside: () => [PIPE.thing()], balanced: BALANCED,
    positions: [
      ...TAKES, { ...hung(-0.25 * goes), name: "shifts", arrives: 0.3 }, { ...hung(0.3 * goes), name: "leads", arrives: 0.6 }, { ...hung(goes), name: "transfers", arrives: 0.3 }, { ...hung(goes), name: "follows", arrives: 0.6 }, { ...hung(goes), name: "held", arrives: 0.5 },
    ],
    contacts: [
      ...stood(), holds(PIPE, lead, { from: "reaches", to: "shifts", sets: "still" }), holds(PIPE, lead, { from: "leads", to: null, sets: "shifts" }, goes), holds(PIPE, other, { from: "reaches", to: "transfers", sets: "still" }), holds(PIPE, other, { from: "follows", to: null, sets: "transfers" }, goes),
    ],
    also: [
      seen.moved(`${other}Palm`, "set/hang", "set/leads", { most: 0.03 }),
    ],
  });
}

/** Both hands let go together, and the body comes down on both feet. */
function drops(name: string, rim: IRim): IStagedCase {
  return setCase(name, {
    beside: () => [rim.thing()], balanced: [...BALANCED, { bodies: ["a"], from: "stood", to: null }],
    positions: [
      ...TAKES, { ...hung(), name: "releases", arrives: 0.5 }, { hips: null, arms: REACHED, hands: EASED, name: "lands", arrives: 0.13 }, { hips: limbs.metres({ y: -0.16, z: 0.02 }), chest: limbs.metres({ z: 0.16 }), arms: [90, 20], sets: "lands", name: "absorbed", arrives: 0.3 }, { hips: { z: 0.1 }, arms: HANGING, name: "stood", arrives: 0.6 },
    ],
    contacts: [
      ...stood(), ...SIDES.map((side) => holds(rim, side, { from: "reaches", to: "releases", sets: "still" })),
      ...SIDES.flatMap((side) => [footing(`${side}ToePads`, { z: 0.1 }, { from: "lands", to: null, sets: "releases" }), footing(`${side}Heel`, { z: 0.1 }, { from: "absorbed", to: null, sets: "lands" })]),
    ],
    also: [...SIDES.map((side) => seen.past(`${side}ToePads`, onPart("ground", "top"), AXES.up, "set/releases", { least: limbs.metre(0.01) })), seen.leans("hips", "neck", AXES.up, "set/stood", { most: 15 })],
  });
}

/** The slab behind the rim, metres: its thickness, its depth, and the gap for the fingers. */
const SLAB = { thick: 0.2, deep: 1.2, gap: 0.06 } as const;

/** Up over the rim onto straight arms, one foot and the other one onto the slab behind it, and only then the hands let go. */
function climbsOver(name: string, lead: AutoMovieBodySide, crouches: boolean): IStagedCase {
  const other: AutoMovieBodySide = otherOf(lead);
  const [feet, top] = [AHEAD + SLAB.gap + 0.28, HIGH - 0.0155] as const;
  // The hips stay behind the hands until both feet are up there.
  const [rim, slab] = [{ y: top }, { y: top, z: feet }] as const;
  const folded: IPose = { over: rim, hips: limbs.metres({ y: -0.7, z: -0.05 }), chest: limbs.metres({ z: 0.16 }), arms: HANGING, hands: GRIPPED };
  const low: IPose = { over: slab, hips: limbs.metres({ y: -0.47, z: -0.1 }), chest: limbs.metres({ z: 0.1 }), arms: [40, 10] };
  const last: IPose = crouches ? low : { over: slab, hips: limbs.metres({ z: -0.04 }), arms: HANGING };
  // The edge looks at who hangs there, so its axes run the other way.
  const steps = (side: AutoMovieBodySide, from: string, sets: string): IContact => tumbleWay.sole(side, { x: -0.14 * outOf(side), z: -0.28 }, 180, { from, to: null, sets }, onPart("landing", "top"));
  return setCase(name, {
    beside: () => [
      PIPE.thing(), placeModel({ declaration: AutoMovieArchetypeWall.create({ location: here(), id: "landing", kind: "low", height: SLAB.thick, length: 2, thickness: SLAB.deep, mass: 1150 }), at: { x: 0, y: top - SLAB.thick, z: AHEAD + SLAB.gap + SLAB.deep / 2 }, facing: 180, fixed: true }),
    ],
    balanced: [...BALANCED, { bodies: ["a"], from: "risen", to: null }],
    positions: [
      ...TAKES, { over: rim, hips: limbs.metres({ y: -1.51, z: -0.02 }), chest: limbs.metres({ z: -0.05 }), arms: REACHED, hands: GRIPPED, name: "pulled", arrives: 0.7 }, { over: rim, hips: limbs.metres({ y: -1.21, z: -0.08 }), chest: limbs.metres({ z: 0.12 }), arms: HANGING, hands: GRIPPED, name: "turned", arrives: 0.5 }, { over: rim, hips: limbs.metres({ y: -0.9, z: -0.04 }), chest: limbs.metres({ z: 0.12 }), arms: HANGING, hands: GRIPPED, name: "pressed", arrives: 0.6 },
      { ...folded, name: "first", arrives: 0.6 }, { ...folded, name: "second", arrives: 0.6 }, { ...low, name: "frees", arrives: 0.5, hands: EASED }, { ...last, name: "risen", arrives: 0.6 }, { ...last, name: "kept", arrives: 0.5 },
    ],
    contacts: [...stood(), ...SIDES.map((side) => holds(PIPE, side, { from: "reaches", to: "second", sets: "still" })), steps(lead, "first", "pressed"), steps(other, "second", "first")],
    also: [
      ...SIDES.map((side) => seen.past(`${side}Sole`, onPart("landing", "top"), AXES.up, ["set/second", "set/kept"], { least: -0.01, most: 0.02 })),
      ...(crouches ? SIDES.map((side) => legSeen.bent(side, "set/kept", 90, 140)) : []),
    ],
  });
}

/** Both palms and a knee go onto a knee-high wall, the other foot between them, and the body stands up on it. */
function scrambles(name: string, knee: AutoMovieBodySide): IStagedCase {
  const other: AutoMovieBodySide = otherOf(knee);
  const [height, away, deep] = [0.5, 0.4, 1] as const;
  const top: IAutoMovieFrameReference = onPart("ledge", "top");
  /** A place on the wall, metres to the left and in from its edge, which looks at the person. */
  const on = (side: AutoMovieBodySide, x: number, inward: number) => ({ x: -x * outOf(side), z: -inward });
  const raised = (side: AutoMovieBodySide): IAutoMovieMotionPlacing => footRaised(side, { y: height + 0.12, z: away - 0.05 });
  /** On the wall, counted from its edge. */
  const over = { y: height, z: away } as const;
  const low: IPose = { over, hips: limbs.metres({ y: -0.46, z: 0.14 }), chest: limbs.metres({ z: 0.32 }), arms: HANGING, hands: FREE };
  return setCase(name, {
    beside: () => [placeModel({ declaration: AutoMovieArchetypeWall.create({ location: here(), id: "ledge", kind: "low", height, length: 1.4, thickness: deep, mass: 1600 }), at: { x: 0, y: 0, z: away + deep / 2 }, facing: 180, fixed: true })],
    positions: [
      { hips: limbs.metres({ y: -0.12, z: 0.1 }), chest: limbs.metres({ z: 0.42 }), arms: HANGING, hands: FREE, name: "palms", arrives: 0.7 }, { hips: limbs.metres({ x: 0.05 * outOf(other), y: -0.02, z: 0.2 }), chest: limbs.metres({ z: 0.52 }), arms: HANGING, hands: FREE, name: "lifts", arrives: 0.4, feet: [floorWay.raised(`${knee}LowerLeg`, { y: height + 0.13, z: away - 0.02 })] },
      { over, hips: limbs.metres({ y: -0.52, z: 0.02 }), chest: limbs.metres({ z: 0.3 }), arms: HANGING, hands: FREE, name: "knee", arrives: 0.4 }, { over, hips: limbs.metres({ y: -0.5, z: 0.05 }), chest: limbs.metres({ z: 0.32 }), arms: HANGING, hands: FREE, name: "swings", arrives: 0.4, feet: [raised(other)] }, { over, hips: limbs.metres({ y: -0.48, z: 0.1 }), chest: limbs.metres({ z: 0.32 }), arms: HANGING, hands: FREE, name: "step", arrives: 0.35 },
      { ...low, name: "follows", arrives: 0.35, feet: [raised(knee)] }, { ...low, name: "feet", arrives: 0.3 }, { ...low, arms: [40, 10], name: "freed", arrives: 0.4, hands: EASED }, { over, hips: limbs.metres({ z: 0.18 }), arms: HANGING, name: "risen", arrives: 0.7 }, { over, hips: limbs.metres({ z: 0.18 }), arms: HANGING, name: "kept", arrives: 0.3 },
    ],
    contacts: [
      ...FOOT_PARTS.map((part) => footing(`${knee}${part}`, {}, { from: "begin", to: "palms", sets: null })), footing(`${other}Heel`, {}, { from: "begin", to: "palms", sets: null }), footing(`${other}ToePads`, {}, { from: "begin", to: "knee", sets: null }),
      ...SIDES.map((side) => tumbleWay.palm(side, on(side, 0.24, 0.3), { from: "palms", to: "feet", sets: "still" }, 180, top)),
      { a: shifted(top, on(knee, 0.09, 0.12)), b: onPart("a", `${knee}Knee`), hold: { ...tilted(45), x: ZERO, y: ZERO, z: ZERO }, from: "knee", to: "step", sets: null },
      tumbleWay.sole(other, on(other, 0.1, 0.22), 180, { from: "step", to: null, sets: null }, top), tumbleWay.sole(knee, on(knee, 0.1, 0.22), 180, { from: "feet", to: null, sets: null }, top),
    ],
    balanced: [{ bodies: ["a"], from: "begin", to: "still" }, { bodies: ["a"], from: "freed", to: null }],
    also: [
      seen.past(`${knee}Knee`, top, AXES.up, ["set/knee", "set/step"], { least: -0.01, most: 0.02 }), ...SIDES.map((side) => seen.past(`${side}Sole`, top, AXES.up, ["set/feet", "set/kept"], { least: -0.01, most: 0.02 })),
      seen.leans("hips", "neck", AXES.up, "set/kept", { most: 15 }),
    ],
  });
}

/** From the seat on a wall both palms brace beside it, the seat slides over the edge, and both feet take the body. Metres count from the sitter. */
function slidesOff(): IStagedCase {
  const [height, back, deep, inset] = [0.6, 0.2, 0.6, 0.2] as const;
  const top: IAutoMovieFrameReference = onPart("ledge", "top");
  const seat: number = -back - inset;
  const feet: number = 0.03;
  // The hips were over the wall by less than they stand over the ground.
  const upright: IPose = { over: { y: -height, z: feet - seat }, hips: limbs.metres({ y: limbs.HIPS - 0.11, z: -0.03 }), arms: HANGING };
  return satCase("climb-slide-off", { on: { x: 0, y: height, z: seat }, sole: height - 0.45, ahead: 0 }, {
    beside: () => [placeModel({ declaration: AutoMovieArchetypeWall.create({ location: here(), id: "ledge", kind: "low", height, length: 1.4, thickness: deep, mass: 1200 }), at: { x: 0, y: 0, z: -back - deep / 2 }, fixed: true })],
    positions: [
      { hips: {}, chest: { z: 0.08 }, arms: HANGING, hands: FREE, name: "braced", arrives: 0.5 }, { hips: { y: -0.01, z: inset - 0.02 }, chest: { z: inset + 0.1 }, arms: HANGING, hands: FREE, name: "slides", arrives: 0.5 },
      { hips: { y: -0.02, z: inset + 0.14 }, chest: { z: inset + 0.3 }, arms: HANGING, hands: FREE, name: "lands", arrives: 0.3 }, { ...upright, name: "stood", arrives: 0.7 }, { ...upright, name: "kept", arrives: 0.3 },
    ],
    contacts: [
      { a: top, b: onPart("a", "seat"), hold: { ...tilted(50), x: OPEN, y: ZERO, z: OPEN }, from: "begin", to: "lands", sets: null }, ...SIDES.map((side) => tumbleWay.palm(side, { x: 0.27 * outOf(side), z: -0.1 }, { from: "braced", to: "lands", sets: "still" }, 0, top)),
      ...SIDES.map((side) => tumbleWay.sole(side, { x: 0.1 * outOf(side), z: feet }, 0, { from: "lands", to: null, sets: "slides" })),
    ],
    balanced: [{ bodies: ["a"], from: "begin", to: "braced" }, { bodies: ["a"], from: "stood", to: null }],
    also: [seen.past("seat", top, AXES.up, "set/braced", { least: -0.01, most: 0.03 }), seen.past("seat", top, AXES.up, "set/kept", { least: limbs.metre(0.1) }), seen.leans("hips", "neck", AXES.up, "set/kept", { most: 15 })],
  });
}
