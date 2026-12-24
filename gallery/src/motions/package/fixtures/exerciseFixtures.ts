import {
  AutoMovieArchetypeBarbell, AutoMovieArchetypeBench, AutoMovieArchetypeCableMachine, AutoMovieArchetypeDumbbell,
  AutoMovieArchetypeExerciseBall, AutoMovieArchetypeLegPress, AutoMovieArchetypeLeverMachine, AutoMovieArchetypeParallelBars,
  AutoMovieArchetypePlyoBox, AutoMovieArchetypePullUpBar,
} from "@automovie/archetypes";
import type { AutoMovieHumanSide, IAutoMovieCompilerLocation, IAutoMovieMotionPerformance } from "@automovie/interface";
import type { AutoMovieMotionHumanEveryday } from "@automovie/motions";

import { SceneBuild } from "../../../scenes/data/SceneBuild";
import { MotionFixture } from "./MotionFixture";

type Prop = IAutoMovieMotionPerformance.IProp;

const { act }: typeof SceneBuild = SceneBuild;
const { at, fixture, inHand, loose, siteOf, work, world } = MotionFixture;

const LOCATION: IAutoMovieCompilerLocation = {
  file: "gallery/src/motions/package/fixtures/exerciseFixtures.ts", line: 1, column: 1,
};

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/** Two repetitions of each strength exercise on the floor, on one leg, under a bar, on a bench and in a machine. */
export function exerciseFixtures(): readonly MotionFixture[] {
  return [...oneLeg(), ...floor(), ...jumps(), ...hung(), ...barbell(), ...onBench(), ...machines(), ...carried()];
}

const SET = {
  count: 2, pause: 0.4, tempo: { eccentricDuration: 1.4, bottomPauseDuration: 0.3, concentricDuration: 1.1 },
} as const;
const EASED = { ...SET, enter: 1.4, release: 1.4 } as const;

function oneLeg(): readonly MotionFixture[] {
  const stepped = { ...SET, step: 0.6, lift: 0.06, side: "right" } as const;
  return [
    work({ play: act("reverseLunge", stepped) }),
    work({ play: act("lateralLunge", stepped) }),
    work({ play: act("walkingLunge", stepped) }),
    work({
      props: [flat(0, -0.85, 90)],
      play: act("bulgarianSplitSquat", { ...EASED, side: "right", lift: 0.08, bench: siteOf("bench", "surface") }),
    }),
    work({ props: [box(0.35, 0.5)], play: act("stepUp", { ...stepped, box: siteOf("box", "surface") }) }),
    work({ play: act("pistolSquat", { ...EASED, side: "right" }) }),
    work({ props: SIDES.map((side) => dumbbell(side)), play: act("singleLegDeadlift", { ...EASED, side: "right", load: PAIR }) }),
  ];
}

function floor(): readonly MotionFixture[] {
  const held = { enter: 1.2, hold: 2.5, release: 1.2 } as const;
  const seat = { before: [sit("bench", "edge")], props: [flat(0, -0.3, -90)] };
  return [
    work({ before: [lie("prone")], play: act("forearmPlank", held) }),
    work({ before: [lie("supine")], play: act("hollowHold", held) }),
    work({ before: [lie("supine")], play: act("deadBug", { ...EASED, side: "right" }) }),
    work({ before: [lie("prone")], play: act("superman", EASED) }),
    work({ ...seat, play: act("benchDip", { ...EASED, bench: siteOf("bench", "edge") }) }),
  ];
}

function jumps(): readonly MotionFixture[] {
  const jumped = {
    count: 2, pause: 0.6, flight: 0.45, absorb: 0.3, recover: 0.6,
    tempo: { eccentricDuration: 0.5, bottomPauseDuration: 0, concentricDuration: 0.3 },
  } as const;
  return [
    work({
      props: [box(0.4, 0.65)],
      play: act("boxJump", { ...jumped, side: "right", step: 0.7, lift: 0.06, box: siteOf("box", "surface") }),
    }),
    work({ play: act("broadJump", { ...jumped, distance: 1.3 }) }),
    work({ play: act("tuckJump", { ...jumped, flight: 0.55 }) }),
  ];
}

function hung(): readonly MotionFixture[] {
  const bar = siteOf("bar", "bar");
  return [
    work({ props: [pullUpBar(OVERHEAD, 0)], play: act("hangingLegRaise", { ...EASED, bar, width: 0.5 }) }),
    // The bar hangs over the chest of a performer who has lain back from the mark.
    work({ before: [lie("supine")], props: [pullUpBar(0.76, -1.1)], play: act("invertedRow", { ...EASED, bar, width: 0.6 }) }),
    work({
      props: [fixture("bar", AutoMovieArchetypeParallelBars.create({
        location: LOCATION, id: "bar", kind: "dipStation", spacing: 0.42, upright: 0.025, mass: 40,
        height: OVERHEAD, diameter: 0.034, length: 1.2, posts: 1.1,
      }), at(0, 0, 0))],
      play: act("neutralPullUp", { ...EASED, handles: { left: siteOf("bar", "barLeft"), right: siteOf("bar", "barRight") } }),
    }),
  ];
}

function barbell(): readonly MotionFixture[] {
  const stage = { before: TAKEN, props: [loaded()] };
  /** One jerk with its two steps takes longer than a press. */
  const jerk = 2.2;
  const jerked = { ...EASED, tempo: { ...SET.tempo, concentricDuration: jerk }, side: "right", load: BAR } as const;
  return [
    work({ ...stage, play: act("pushPress", { ...EASED, load: BAR }) }),
    work({ ...stage, play: act("jerk", jerked) }),
    work({ ...stage, play: act("cleanAndJerk", { ...jerked, rack: 1, jerk }) }),
    work({ ...stage, play: act("thruster", { ...EASED, load: BAR }) }),
    work({ ...stage, play: act("sumoDeadlift", { ...EASED, load: BAR }) }),
    work({ ...stage, play: act("uprightRow", { ...EASED, load: BAR }) }),
  ];
}

function onBench(): readonly MotionFixture[] {
  const lain = { ...EASED, on: siteOf("bench", "surface") };
  const withBar = (slope: number) => ({ before: [...TAKEN, sit("bench")], props: [adjustable(slope), loaded()] });
  const withPair = (slope: number) => ({ before: [sit("bench")], props: [adjustable(slope), ...SIDES.map((side) => dumbbell(side))] });
  return [
    work({ ...withBar(45), play: act("inclinePress", { ...lain, incline: 45, load: BAR }) }),
    work({ ...withPair(0), play: act("dumbbellPress", { ...lain, incline: 0, load: PAIR }) }),
    work({ ...withPair(0), play: act("chestFly", { ...lain, load: PAIR }) }),
    work({ ...withBar(0), play: act("pullover", { ...lain, load: BAR }) }),
    work({ ...withBar(0), play: act("lyingTricepsExtension", { ...lain, load: BAR }) }),
    work({
      // The bench stands ahead, on the side of the hand and the knee that go on it.
      props: [flat(0.28, 0.45, 0), dumbbell("right")],
      play: act("supportedRow", { ...lain, side: "right", lift: 0.05, load: { prop: PAIR.props.right, hand: "right" } }),
    }),
  ];
}

function machines(): readonly MotionFixture[] {
  const set = { ...EASED, on: "machine" } as const;
  const grips = { ...set, hands: { left: "leftGrip", right: "rightGrip" } } as const;
  return [
    work({
      before: [sit("machine")], props: [cable({
        height: 2.21, width: 1.067, selected: 45, ratio: 1, low: 2.05, high: 2.05, reach: 0.4, draw: 1, handleLength: 1.2, hands: 0.9,
        seat: { height: 0.5, width: 0.4, depth: 0.35, thickness: 0.06, ahead: 0.35, knees: { rise: 0.24, ahead: 0.14, diameter: 0.12 } },
      }, 0.2)],
      play: act("pulldown", { ...grips, travels: [{ joint: "draw", start: 0.2, effort: 0.8 }] }),
    }),
    work({
      before: [sit("machine")], props: [cable({
        height: 1.8, width: 0.7, selected: 40, ratio: 1, low: 0.45, high: 0.45, reach: 0.2, hang: 0.1, draw: 0.95,
        seat: { height: 0.4, width: 0.36, depth: 0.4, thickness: 0.06, ahead: 1 },
      }, 0.8)],
      play: act("seatedRow", {
        ...grips, travels: [{ joint: "aim", start: 117, effort: 100 }, { joint: "draw", start: 0.34, effort: 0.76 }],
      }),
    }),
    work({
      props: [column(2.05, 0.48)],
      play: act("pushdown", { ...grips, travels: [{ joint: "draw", start: 0.66, effort: 1.07 }, { joint: "aim", effort: 11 }] }),
    }),
    work({
      props: [column(1.6, 1.38)],
      play: act("facePull", {
        ...grips, travels: [{ joint: "aim", start: 80, effort: 87 }, { joint: "draw", start: 0.39, effort: 0.83 }],
      }),
    }),
    work({
      before: [sit("machine", "seat", { posture: { pitch: -40, joints: {} }, footrests: true })], props: [legPressMachine()],
      play: act("legPress", {
        ...set, seat: "seat", feet: { left: "leftFoot", right: "rightFoot" }, hands: { left: "leftHold", right: "rightHold" },
        travels: [{ joint: "press", effort: 0.22 }],
      }),
    }),
    // The performer stands between the end of the pad and the roller, and lies down on the pad ahead.
    work({
      props: [fixture("machine", AutoMovieArchetypeLeverMachine.create({
        location: LOCATION, id: "machine", tube: 0.06, mass: 170, end: { type: "roller", diameter: 0.11 },
        seat: { height: 0.5, width: 0.43, depth: 1.3, thickness: 0.05 }, pivot: { height: 0.56, ahead: 0.03 },
        lever: { arm: 0.38, spacing: 0.52, start: 95, travel: 110, way: "raise" },
        stack: { mass: 90, selected: 30, width: 0.3, depth: 0.12, height: 0.5, rise: 0.35, top: 0.99, behind: 1.6 },
      }), at(0, 0, 0.15, 180))],
      play: act("legCurl", {
        ...set, lever: "lever", knees: { start: 5, effort: 110 }, body: { type: "prone", pad: siteOf("machine", "seat") },
      }),
    }),
  ];
}

function carried(): readonly MotionFixture[] {
  return [
    work({
      props: SIDES.map((side) => dumbbell(side, 20)),
      play: act("farmersCarry", { load: PAIR, route: { target: world(0, 0, 3) }, seconds: 4, hold: 0.6 }),
    }),
    work({
      before: SIDES.map((hand) => act("pickUp", { prop: "ball", handle: `${hand}Grip`, hand, lift: 0, reach: 0.45 })),
      props: [loose("ball", AutoMovieArchetypeExerciseBall.create({
        location: LOCATION, id: "ball", fill: "solid", diameter: 0.23, mass: 4, material: "rubber", rebound: { drop: 1.8, rise: 1 },
      }), at(0, 0.9, 0.3))],
      play: act("medicineBallSlam", { ...EASED, ball: "ball", slam: 0.3, rebound: 0.6 }),
    }),
    work({
      // Down over the free hand and hip, with the weight in the other hand.
      before: [lie("supine", "left")], props: [dumbbell("right")],
      play: act("turkishGetUp", {
        count: 1, pause: 1, enter: 1.5, release: 1.5, tempo: { eccentricDuration: 8, bottomPauseDuration: 0.5, concentricDuration: 8 },
        side: "right", weight: PAIR.props.right,
      }),
    }),
  ];
}

/** Go down from standing to the floor over one hip, or onto the front. */
function lie(kind: "supine" | "prone", side: AutoMovieHumanSide = "right"): SceneBuild.Action {
  const down = { from: "standing", lead: side, kneel: 1.2, stage: 1.2, hold: 0.5 } as const;
  return act("lieDown", kind === "supine" ? { ...down, kind, side } : { ...down, kind });
}

/** Sit down on what stands behind the performer. */
function sit(
  carrier: string, point: string = "seat",
  way: Partial<Pick<Parameters<typeof AutoMovieMotionHumanEveryday.sit>[0], "posture" | "footrests">> = {},
): SceneBuild.Action {
  return act("everydaySit", { descent: 0.8, forward: 0.4, settle: 0.4, hold: 0.3, seat: { carrier, point }, ...way });
}

const BAR = { prop: "bar", grips: { left: "gripLeft", right: "gripRight" } } as const;
const PAIR = { props: { left: "dumbbellLeft", right: "dumbbellRight" } } as const;

/** One hand and then the other takes the barbell of {@link loaded}. */
const TAKEN: readonly SceneBuild.Action[] = SIDES.map((hand) =>
  act("pickUp", { prop: "bar", handle: BAR.grips[hand], hand, lift: 0, reach: 0.45 }));

/** A 60 kg barbell that waits at the height of the hips. */
function loaded(): Prop {
  return loose("bar", AutoMovieArchetypeBarbell.create({
    location: LOCATION, id: "bar", kind: "mens", grip: 0.6, hand: 0.1, load: 20, disc: 0.45, stack: 0.065,
  }, 1), at(0, 0.9, 0.28));
}

/** A dumbbell held from the first second. */
function dumbbell(hand: AutoMovieHumanSide, mass: number = 6): Prop {
  const id: string = PAIR.props[hand];
  return inHand(id, AutoMovieArchetypeDumbbell.create({
    location: LOCATION, id, kind: "fixed", handle: 0.13, diameter: 0.034, squat: 0.9, mass,
  }, 1), hand, "grip");
}

function box(height: number, ahead: number): Prop {
  return fixture("box", AutoMovieArchetypePlyoBox.create({
    location: LOCATION, id: "box", kind: "wood", height, width: 0.7, depth: 0.5, mass: 19,
  }), at(0, 0, ahead));
}

function flat(aside: number, ahead: number, degrees: number): Prop {
  return fixture("bench", AutoMovieArchetypeBench.create({
    location: LOCATION, id: "bench", kind: "flat", length: 1.25, mass: 30, pad: 0.05, leg: 0.03, inset: 0.15, seat: 0.3,
  }, 1), at(aside, 0, ahead, degrees));
}

/** A bench behind the performer with its back at a slope. */
function adjustable(slope: number): Prop {
  return {
    ...fixture("bench", AutoMovieArchetypeBench.create({
      location: LOCATION, id: "bench", kind: "adjustable", back: 0.9, seat: 0.3, gap: 0.03, width: 0.3, height: 0.44,
      incline: 85, decline: 0, tilt: 30, pad: 0.05, axle: 0.02, tube: 0.07, backInset: 0.08, seatInset: 0.15,
      front: 0.33, rear: 0.9, frontFoot: 0.19, rearFoot: 0.6, prop: 0.42, propFoot: 0.5, mass: 45, padMass: 9,
    }), at(0, 0, -0.4)),
    travels: { backAngle: slope },
  };
}

/** Metres to a bar that somebody of average height reaches from the floor. */
const OVERHEAD = 2.12;

function pullUpBar(height: number, ahead: number): Prop {
  return fixture("bar", AutoMovieArchetypePullUpBar.create({
    location: LOCATION, id: "bar", kind: "gym", height, length: 1.15, diameter: 0.031, upright: 0.03, mass: 27.5,
  }), at(0, 0, ahead));
}

/** What the cable machines of these sets have alike. */
const CABLE = {
  tube: 0.06, stackWidth: 0.3, stackDepth: 0.15, stackHeight: 0.9, stackMass: 90, pulley: 0.12, cable: 0.006,
  depth: 0.75, mass: 180, hang: 0.2, handleLength: 0.5, handleDiameter: 0.028, hands: 0.36, hand: 0.1,
} as const;

function cable(
  form: Partial<AutoMovieArchetypeCableMachine.IParams>
    & Pick<AutoMovieArchetypeCableMachine.IParams, "height" | "width" | "selected" | "ratio" | "low" | "high" | "reach" | "draw">,
  ahead: number,
): Prop {
  return fixture("machine", AutoMovieArchetypeCableMachine.create({ location: LOCATION, id: "machine", ...CABLE, ...form }), at(0, 0, ahead));
}

/** A column ahead of the performer with its pulley at one height. */
function column(pulley: number, ahead: number): Prop {
  return cable({ height: 2.2, width: 0.7, selected: 20, ratio: 2, low: pulley, high: pulley, reach: 0.18, draw: 2 }, ahead);
}

/** A leg press of 45 degrees whose plate rests where the knees are bent about square. */
function legPressMachine(): Prop {
  return fixture("machine", AutoMovieArchetypeLegPress.create({
    location: LOCATION, id: "machine", incline: 45, rail: 1.35, gauge: 0.5, low: 0.25, ahead: 0.05, start: 0.5, travel: 0.5, tube: 0.06,
    mass: 150, sledMass: 45, carriage: 0.3,
    seat: { height: 0.35, width: 0.45, depth: 0.35, thickness: 0.07 }, back: { length: 0.75, thickness: 0.07, lean: 40 },
    plate: { width: 0.75, height: 0.6, thickness: 0.005 }, pegs: { length: 0.3, diameter: 0.05, rise: 0.3 },
    holds: { spacing: 0.56, height: 0.45, length: 0.12, diameter: 0.032 },
  }), at(0, 0, -0.2));
}
