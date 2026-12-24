import { AutoMovieArchetypeCableMachine, AutoMovieArchetypeLegPress, AutoMovieArchetypeLeverMachine } from "@automovie/archetypes";
import type { AutoMovieHumanSide, IAutoMovieMotionHumanPlay, IAutoMovieMotionPerformance } from "@automovie/interface";

import { sided } from "../../../internal/social-act/sided";
import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanMachine as Machine } from "../../../templates/activity/exercise/AutoMovieMotionHumanMachine";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { exerciseSeen as seen } from "../internal/exerciseSeen";
import { socialActCase } from "../internal/socialActCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

const { AHEAD, HIPS, SIDES, UP } = seen;

/** Each case judges what stays on the machine, how the body rests and which joints bend. */
export function machineSetFeatures(): readonly IMotionFeatureCase[] {
  return [
    ...([15, 30] as const).map((lean) => lifted(`machine-set-pulldown-${lean}`, Machine.pulldown({
      ...SET, hands: GRIPS, lean, travels: [{ joint: "draw", start: 0.2, effort: 0.8 }],
    }), [
      ...held(GRIPS), leaning(lean),
      ...SIDES.flatMap((side): IMotionFeaturePromise[] => [
        seen.bent(`${side}LowerArm`, LOWS, -5, 40),
        // The bar comes down to the upper chest, and the elbows below the shoulders.
        seen.past(grip(side), seen.spot("throat"), UP, TOPS, -0.25, 0.05),
        seen.past(seen.joint(`${side}LowerArm`), seen.joint(`${side}UpperArm`), UP, TOPS, -1, -0.12),
        seen.rises(grip(side), "concentricStart1", "top1", -0.63, -0.57),
      ]),
      ...seatedFeet(), { type: "end", base: "seated" },
    ], { props: [pulldownMachine()], before: [sat()] })),
    lifted("machine-set-seated-row", Machine.seatedRow({
      ...SET, hands: GRIPS,
      travels: [{ joint: "aim", start: 117, effort: 100 }, { joint: "draw", start: 0.34, effort: 0.76 }],
    }), [
      ...held(GRIPS), leaning(0),
      ...SIDES.flatMap((side): IMotionFeaturePromise[] => [
        seen.bent(`${side}LowerArm`, LOWS, -5, 40),
        // The handle comes to the front of the stomach and the elbow goes behind the trunk, close to it.
        seen.past(grip(side), seen.spot("abdomen"), AHEAD, TOPS, -0.02, 0.15),
        seen.past(seen.joint(`${side}LowerArm`), seen.joint(`${side}UpperArm`), AHEAD, TOPS, -1, -0.08),
        seen.past(seen.joint(`${side}LowerArm`), seen.joint(`${side}UpperArm`), seen.outward(side), TOPS, -0.1, 0.15),
      ]),
      ...seatedFeet(), { type: "end", base: "seated" },
    ], { props: [rowMachine()], before: [sat()] }),
    lifted("machine-set-pushdown", Machine.pushdown({
      ...SET, hands: GRIPS,
      travels: [{ joint: "draw", start: 0.66, effort: 1.07 }, { joint: "aim", effort: 11 }],
    }), [
      ...held(GRIPS), leaning(0),
      ...SIDES.flatMap((side): IMotionFeaturePromise[] => [
        // The elbow keeps its place at the side while the forearm goes down.
        seen.past(seen.joint(`${side}UpperArm`), seen.joint(`${side}LowerArm`), UP, [...LOWS, ...TOPS], 0.22),
        seen.bent(`${side}LowerArm`, LOWS, 80, 120), seen.bent(`${side}LowerArm`, TOPS, -5, 30),
        seen.foot(side, true, THROUGH),
      ]),
      { type: "end", base: "standing" },
    ], { props: [column(2.05, 0.48)] }),
    lifted("machine-set-face-pull", Machine.facePull({
      ...SET, hands: GRIPS,
      travels: [{ joint: "aim", start: 80, effort: 87 }, { joint: "draw", start: 0.39, effort: 0.83 }],
    }), [
      ...held(GRIPS), leaning(0),
      ...SIDES.flatMap((side): IMotionFeaturePromise[] => [
        seen.bent(`${side}LowerArm`, LOWS, -5, 40), seen.bent(`${side}LowerLeg`, [...LOWS, ...TOPS], 5, 25),
        // The rope comes before the face, and the upper arms are level and out.
        seen.past(grip(side), seen.spot("nose"), AHEAD, TOPS, 0, 0.15),
        seen.level(seen.joint(`${side}UpperArm`), seen.joint(`${side}LowerArm`), TOPS),
        seen.past(seen.joint(`${side}LowerArm`), seen.joint(`${side}UpperArm`), seen.outward(side), TOPS, 0.12),
        seen.foot(side, true, THROUGH),
      ]),
      { type: "end", base: "standing" },
    ], { props: [column(1.6, 1.38)] }),
    lifted("machine-set-leg-press", Machine.legPress({
      ...SET, seat: "seat", feet: SOLES, hands: HOLDS, travels: [{ joint: "press", effort: 0.22 }],
    }), [
      ...held(HOLDS), seen.still(HIPS, "concentricStart1", "release"),
      ...SIDES.flatMap((side): IMotionFeaturePromise[] => [
        // The sole stays on the plate from about a right angle of the knee to nearly straight, never locked.
        { type: "apart", a: seen.sole(side), b: site(SOLES[side]), during: seen.at(...LOWS, seen.between("concentricStart1", "top1"), ...TOPS), maximum: 0.05 },
        seen.bent(`${side}LowerLeg`, LOWS, 70, 110), seen.bent(`${side}LowerLeg`, TOPS, 3, 45),
      ]),
      { type: "end", base: "seated" },
    ], { props: [legPressMachine()], before: [sat({ posture: { pitch: -40, joints: {} }, footrests: true })] }),
    lifted("machine-set-leg-curl-prone", Machine.legCurl({
      ...SET, lever: "lever", knees: { start: 5, effort: 110 }, body: { type: "prone", pad: socialActCase.siteOf("machine", "seat") },
    }), [
      ...curled(5, 110),
      // The body lies along the pad with the breast on it.
      seen.level(HIPS, seen.joint("head"), [...LOWS, ...TOPS]),
      seen.past(seen.spot("sternum"), { type: "world", point: { x: 0, y: PAD, z: 0 } }, UP, [...LOWS, ...TOPS], -0.03, 0.1),
      ...SIDES.flatMap((side) => [
        seen.level(HIPS, seen.joint(`${side}LowerLeg`), [...LOWS, ...TOPS]),
        { type: "contact" as const, part: side === "left" ? "leftLowerLeg" as const : "rightLowerLeg" as const, with: "machine", open: true, during: THROUGH },
        seen.foot(side, false, THROUGH),
      ]),
      { type: "end", base: "standing" },
    ], { props: [proneMachine()] }),
    lifted("machine-set-leg-curl-seated", Machine.legCurl({
      ...SET, lever: "lever", knees: { start: 5, effort: 90 },
      body: { type: "seated", back: socialActCase.siteOf("machine", "backRest"), lean: 15 },
    }), [
      ...curled(5, 90), leaning(15),
      { type: "contact", part: "back", with: "machine", open: true, during: THROUGH },
      ...SIDES.flatMap((side) => [seen.levelThigh(side, [...LOWS, ...TOPS]), seen.foot(side, false, THROUGH)]),
      { type: "end", base: "seated" },
    ], { props: [seatedMachine()], before: [sat()] }),
  ];
}

const TEMPO = { eccentricDuration: 1.6, bottomPauseDuration: 0.3, concentricDuration: 1.1 } as const;
const SET = { on: "machine", count: 2, pause: 0.5, enter: 2, release: 2, tempo: TEMPO } as const;
const GRIPS = { left: "leftGrip", right: "rightGrip" } as const;
const HOLDS = { left: "leftHold", right: "rightHold" } as const;
const SOLES = { left: "leftFoot", right: "rightFoot" } as const;
const LOWS = ["concentricStart1", "bottom1", "bottom2"] as const;
const TOPS = ["top1", "eccentricStart1", "top2"] as const;
const THROUGH = seen.through("concentricStart1", "release");

/** Height of the pad the prone set lies on, metres. */
const PAD = 0.5;

/** A set whose parts take their own seconds. */
function lifted(
  name: string, action: IAutoMovieMotionHumanPlay, promises: readonly IMotionFeaturePromise[], stage: Parameters<typeof seen.play>[3],
): IMotionFeatureCase {
  return seen.play(name, action, [
    seen.order("concentricStart1", "top1", "eccentricStart1", "bottom1", "concentricStart2", "top2", "eccentricStart2", "bottom2", "release"),
    seen.lasts("concentricStart1", "top1", TEMPO.concentricDuration), seen.lasts("top1", "eccentricStart1", SET.pause),
    seen.lasts("eccentricStart1", "bottom1", TEMPO.eccentricDuration), seen.lasts("bottom1", "concentricStart2", TEMPO.bottomPauseDuration),
    ...promises,
  ], stage);
}

/** A named place of the machine. */
function site(name: string): IMotionFeaturePoint {
  return { type: "site", prop: "machine", site: name };
}

function grip(side: AutoMovieHumanSide): IMotionFeaturePoint {
  return site(GRIPS[side]);
}

/** Each hand keeps to its own handle. */
function held(hands: Readonly<Record<AutoMovieHumanSide, string>>): readonly IMotionFeaturePromise[] {
  return SIDES.map((side) => ({ type: "meet", a: { type: "socket", socket: sided("grip", side) }, b: site(hands[side]), during: THROUGH }));
}

/** The line from the hips to the head leans back by an angle within 10 degrees, in every part of the set. */
function leaning(degrees: number): IMotionFeaturePromise {
  const behind = (angle: number): number => -Math.sin((angle * Math.PI) / 180);
  return {
    type: "past", point: seen.joint("head"), of: HIPS, along: AHEAD, as: "share", during: seen.at(...LOWS, ...TOPS),
    minimum: behind(degrees + 10), maximum: behind(degrees - 10),
  };
}

function seatedFeet(): readonly IMotionFeaturePromise[] {
  return [seen.still(HIPS, "concentricStart1", "release"), ...SIDES.map((side) => seen.foot(side, true, THROUGH))];
}

/** The knees bend between two angles with the roller at the ankles all the way. */
function curled(start: number, effort: number): readonly IMotionFeaturePromise[] {
  return SIDES.flatMap((side): IMotionFeaturePromise[] => [
    seen.bent(`${side}LowerLeg`, LOWS, start - 8, start + 8), seen.bent(`${side}LowerLeg`, TOPS, effort - 8, effort + 8),
    {
      type: "apart", a: seen.joint(`${side}Foot`), b: site("roller"), maximum: 0.3,
      during: seen.at(...LOWS, seen.between("concentricStart1", "top1"), ...TOPS),
    },
    seen.still(seen.joint(`${side}LowerLeg`), "concentricStart1", "top1", 0.05),
  ]);
}

function sat(
  way: Partial<Pick<Parameters<typeof AutoMovieMotionHumanEveryday.sit>[0], "posture" | "footrests">> = {},
): IAutoMovieMotionHumanPlay {
  return AutoMovieMotionHumanEveryday.sit({
    descent: 0.8, forward: 0.4, settle: 0.4, hold: 0.3, seat: { carrier: "machine", point: "seat" }, ...way,
  });
}

const FRAME = { tube: 0.06, stackWidth: 0.3, stackDepth: 0.15, stackHeight: 0.9, stackMass: 90, pulley: 0.12, cable: 0.006 } as const;
const HANDLE = { handleLength: 0.5, handleDiameter: 0.028, hands: 0.36, hand: 0.1 } as const;

/** A pulldown whose seat stands behind the calves and whose bar hangs over the knees. */
function pulldownMachine(): IAutoMovieMotionPerformance.IProp {
  return socialActCase.fixture("machine", AutoMovieArchetypeCableMachine.create({
    location: here(), ...FRAME, height: 2.21, width: 1.067, depth: 0.75, mass: 230, selected: 45, ratio: 1,
    low: 2.05, high: 2.05, reach: 0.4, hang: 0.2, draw: 1, handleLength: 1.2, handleDiameter: 0.028, hands: 0.9, hand: 0.1,
    seat: {
      height: 0.5, width: 0.4, depth: 0.35, thickness: 0.06, ahead: 0.35, knees: { rise: 0.24, ahead: 0.14, diameter: 0.12 },
    },
  }), socialActCase.at(0, 0, 0.2));
}

/** A low pulley a meter before the seat. */
function rowMachine(): IAutoMovieMotionPerformance.IProp {
  return socialActCase.fixture("machine", AutoMovieArchetypeCableMachine.create({
    location: here(), ...FRAME, ...HANDLE, height: 1.8, width: 0.7, depth: 0.75, mass: 170, selected: 40, ratio: 1,
    low: 0.45, high: 0.45, reach: 0.2, hang: 0.1, draw: 0.95,
    seat: { height: 0.4, width: 0.36, depth: 0.4, thickness: 0.06, ahead: 1 },
  }), socialActCase.at(0, 0, 0.8));
}

/** A column ahead of the performer with its pulley at one height. */
function column(pulley: number, ahead: number): IAutoMovieMotionPerformance.IProp {
  return socialActCase.fixture("machine", AutoMovieArchetypeCableMachine.create({
    location: here(), ...FRAME, ...HANDLE, height: 2.2, width: 0.7, depth: 0.75, mass: 180, selected: 20, ratio: 2,
    low: pulley, high: pulley, reach: 0.18, hang: 0.2, draw: 2,
  }), socialActCase.at(0, 0, ahead));
}

/** A leg press of 45 degrees whose plate rests where the knees are bent about square. */
function legPressMachine(): IAutoMovieMotionPerformance.IProp {
  return socialActCase.fixture("machine", AutoMovieArchetypeLegPress.create({
    location: here(), incline: 45, rail: 1.35, gauge: 0.5, low: 0.25, ahead: 0.05, start: 0.5, travel: 0.5, tube: 0.06,
    mass: 150, sledMass: 45, carriage: 0.3,
    seat: { height: 0.35, width: 0.45, depth: 0.35, thickness: 0.07 }, back: { length: 0.75, thickness: 0.07, lean: 40 },
    plate: { width: 0.75, height: 0.6, thickness: 0.005 }, pegs: { length: 0.3, diameter: 0.05, rise: 0.3 },
    holds: { spacing: 0.56, height: 0.45, length: 0.12, diameter: 0.032 },
  }), socialActCase.at(0, 0, -0.2));
}

/** A long pad ahead of the performer, who stands between its end and the roller. */
function proneMachine(): IAutoMovieMotionPerformance.IProp {
  return lever({
    seat: { height: PAD, width: 0.43, depth: 1.3, thickness: 0.05 }, pivot: { height: 0.56, ahead: 0.03 },
    lever: { arm: 0.38, spacing: 0.52, start: 95, travel: 110, way: "raise" },
    stack: { ...STACK, behind: 1.6 },
  }, 0.15, 180);
}

/** A seat behind the calves whose roller waits under straight shanks. */
function seatedMachine(): IAutoMovieMotionPerformance.IProp {
  return lever({
    seat: { height: 0.5, width: 0.43, depth: 0.5, thickness: 0.05 }, back: { length: 0.5, thickness: 0.05, lean: 15 },
    pivot: { height: 0.47, ahead: 0.03 }, lever: { arm: 0.36, spacing: 0.56, start: 85, travel: 90, way: "lower" },
    lap: { rise: 0.21, behind: 0.15, diameter: 0.11 }, stack: { ...STACK, behind: 0.95 },
  }, -0.2, 0);
}

const STACK = { mass: 90, selected: 30, width: 0.3, depth: 0.12, height: 0.5, rise: 0.35, top: 0.99 } as const;

function lever(
  form: Pick<AutoMovieArchetypeLeverMachine.IParams, "seat" | "back" | "pivot" | "lever" | "lap" | "stack">, ahead: number, degrees: number,
): IAutoMovieMotionPerformance.IProp {
  return socialActCase.fixture("machine", AutoMovieArchetypeLeverMachine.create({
    location: here(), tube: 0.06, mass: 170, end: { type: "roller", diameter: 0.11 }, ...form,
  }), socialActCase.at(0, 0, ahead, degrees));
}
