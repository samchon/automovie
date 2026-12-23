import {
  AutoMovieArchetypeBarbell,
  AutoMovieArchetypeDumbbell,
  AutoMovieArchetypeKettlebell,
  AutoMovieArchetypeWall,
} from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanExercise,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionPerformance,
  IAutoMovieVector3,
} from "@automovie/interface";

import { sided } from "../../../internal/social-act/sided";
import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanWorkout } from "../../../templates/activity/exercise/AutoMovieMotionHumanWorkout";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import { socialActCase } from "../internal/socialActCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { MissingMotionFeatureInput } from "./MissingMotionFeatureInput";

interface IExerciseStage {
  mountainHold?: number;
  stepTouch?: Omit<AutoMovieMotionHumanWorkout.IDanceSteps, "kind" | "bpm">;
  boxStep?: Omit<AutoMovieMotionHumanWorkout.IDanceSteps, "kind" | "bpm">;
  bounce?: Omit<AutoMovieMotionHumanWorkout.IDancePlanted, "kind" | "bpm" | "excursion">;
  sway?: Omit<AutoMovieMotionHumanWorkout.IDancePlanted, "kind" | "bpm" | "excursion">;
  spin?: Omit<AutoMovieMotionHumanWorkout.IDancePivot, "kind" | "bpm">;
  underarmTurn?: Omit<AutoMovieMotionHumanWorkout.IDancePivot, "kind" | "bpm">;
}

/**
 * Every standing exercise plays its own movement with no shape from the case, and each
 * case judges what makes that exercise the one its name says.
 */
export function exerciseFeatures(stage: IExerciseStage = {}): readonly IMotionFeatureCase[] {
  return [
    ...exercises(),
    ...rows(),
    ...FLOOR_LIFTS.map((kind) => ({
      ...play(`exercise-row-${kind}`, AutoMovieMotionHumanWorkout.workout({ ...FLOOR_LIFT, kind }), [
        ...liftedFromFloor(kind, (side) => spot(sided("palm", side)), "exercise"),
        { type: "end", base: "standing" },
      ]),
    })),
    // A weight keeps to the hands through the set.
    ...oneHand(), ...eachHand(), ...bothHands(),
    wallSit(),
    ...(
      [
        ["step-touch", { kind: "stepTouch", bpm: 120, count: 4 }],
        ["box-step", { kind: "boxStep", bpm: 120, count: 6 }],
        ["bounce", { kind: "bounce", bpm: 120, count: 4, excursion: 0.05 }],
        ["sway", { kind: "sway", bpm: 120, count: 4, excursion: 0.05 }],
        ["spin", { kind: "spin", bpm: 120, count: 4 }],
        ["underarm-turn", { kind: "underarmTurn", bpm: 120, count: 4 }],
      ] as const
    ).map(
      ([label, params]): IMotionFeatureCase => ({
        name: `exercise-dance-${label}`,
        location: here(),
        performers: [PERFORMER],
        get composition() {
          const { kind, bpm, count } = params;
          let score: AutoMovieMotionHumanWorkout.IDance;
          if (params.kind === "bounce" || params.kind === "sway") {
            const input = stage[params.kind];
            if (!input) throw new MissingMotionFeatureInput(`Missing ${params.kind} beat cues and lead.`);
            score = { ...input, kind: params.kind, bpm, excursion: params.excursion };
          } else if (params.kind === "boxStep" || params.kind === "stepTouch") {
            const input = stage[params.kind];
            if (!input) throw new MissingMotionFeatureInput(`Missing ${params.kind} beats, lead, lift and foot placements.`);
            score = { ...input, kind: params.kind, bpm };
          } else {
            const input = stage[params.kind];
            if (!input) throw new MissingMotionFeatureInput(`Missing ${params.kind} pivot beats and postures.`);
            score = { ...input, kind: params.kind, bpm };
          }
          if (score.beats.length !== count)
            throw new MissingMotionFeatureInput(`${kind} requires exactly ${count} authored beats.`);
          return AutoMovieMotionHumanChain.subject("a").play({
            id: "dance",
            location: here(),
            ...AutoMovieMotionHumanWorkout.dance(score),
          });
        },
        promises: [
          // Each beat takes `60 / bpm` seconds and every figure lasts its beats.
          {
            type: "last",
            from: { type: "film", bound: "start" },
            to: { type: "film", bound: "end" },
            minimum: (params.count * 60) / params.bpm,
          },
          ...danced(params.kind),
          { type: "end", base: "standing" },
        ],
      }),
    ),
    {
      ...play("exercise-mountain-pose", AutoMovieMotionHumanWorkout.mountainPose({ enter: 1.5, hold: 10 }), [
        lasts("settled", { type: "film", bound: "end" }, 10),
        ...planted("settled", "end"),
        still("crown", "settled", "end", 0.03),
        ...SIDES.flatMap((side) => [
          bent(`${side}LowerLeg`, "flexion", ["settled"], -5, 5),
          // The palms look ahead beside the thighs.
          ahead(sided("palm", side), sided("handBack", side), AHEAD, ["settled"], 0.01),
          above(sided("hip", side), sided("palm", side), ["settled"], 0.05),
        ]),
        { type: "past", as: "share", point: spot("crown"), of: { type: "joint", bone: "hips" }, along: UP, during: at("settled"), minimum: 0.98 },
        { type: "end", base: "standing" },
      ]),
    },
    {
      name: "exercise-mountain-pose-quiet",
      location: here(),
      performers: [PERFORMER],
      get composition() {
        if (stage.mountainHold === undefined)
          throw new MissingMotionFeatureInput("A quiet stand requires an authored hold in seconds.");
        return AutoMovieMotionHumanChain.subject("a").play({
          id: "exercise",
          location: here(),
          ...AutoMovieMotionHumanWorkout.mountainPose({ hold: stage.mountainHold }),
        });
      },
      promises: [
        {
          type: "last",
          from: { type: "film", bound: "start" },
          to: { type: "film", bound: "end" },
          minimum: 10,
        },
        ...planted("settled", "end"),
        { type: "end", base: "standing" },
      ],
    },
  ];
}

/** What each figure does on its beats. */
function danced(kind: AutoMovieMotionHumanWorkout.IDance["kind"]): readonly IMotionFeaturePromise[] {
  const beats = (count: number): readonly string[] => Array.from({ length: count }, (_, i) => `beat${i + 1}`);
  const pelvis: IMotionFeaturePoint = { type: "joint", bone: "hips" };
  const soles: readonly IMotionFeaturePoint[] = [
    { type: "socket", socket: "soleLeft" }, { type: "socket", socket: "soleRight" },
  ];
  const film: IMotionFeatureCase.IBetween = {
    type: "between", from: { type: "film", bound: "start" }, to: { type: "film", bound: "end" },
  };
  switch (kind) {
    // One foot comes down on each beat and none between them, and the way out is a step.
    case "stepTouch":
      return [
        { type: "lands", points: soles, instants: beats(4), during: film },
        { type: "travel", point: soles[1]!, from: film.from, to: "beat1", along: RIGHT, minimum: 0.2 },
        { type: "travel", point: pelvis, from: film.from, to: film.to, maximum: 0.05 },
      ];
    case "boxStep":
      return [
        { type: "lands", points: soles, instants: beats(6), during: film },
        { type: "travel", point: soles[0]!, from: film.from, to: "beat1", along: AHEAD, minimum: 0.2 },
        { type: "travel", point: soles[1]!, from: "beat1", to: "beat2", along: LEFT, minimum: 0.1 },
        { type: "travel", point: pelvis, from: film.from, to: film.to, maximum: 0.05 },
      ];
    case "bounce":
      return [
        { type: "extreme", point: pelvis, along: UP, which: "lowest", instants: beats(3) },
        { type: "travel", point: pelvis, measure: "height", from: film.from, to: "beat1", minimum: -0.07, maximum: -0.03 },
      ];
    case "sway":
      return [
        { type: "extreme", point: pelvis, along: LEFT, which: "either", instants: beats(4) },
        { type: "travel", point: pelvis, from: "beat1", to: "beat2", along: LEFT, minimum: 0.03 },
        { type: "travel", point: pelvis, from: "beat2", to: "beat3", along: LEFT, maximum: -0.03 },
      ];
    // The shoulders face ahead, then back, then ahead again over a foot that keeps its place.
    case "spin":
    case "underarmTurn":
      return [
        ...(["beat1", "beat3"] as const).map((beat) => ahead("shoulderRight", "shoulderLeft", RIGHT, [beat], 0.15)),
        ahead("shoulderRight", "shoulderLeft", LEFT, ["beat2"], 0.15),
        { type: "travel", point: { type: "joint", bone: "leftToes" }, from: "beat1", to: "beat3", maximum: 0.05 },
        { type: "height", bones: ["rightFoot"], during: at("beat1", "beat2", "beat3"), minimum: 0.05 },
        foot("right", true, ["beat4"]),
        ...(kind === "underarmTurn" ? [above("palmRight", "crown", ["beat1", "beat2", "beat3"], 0.05)] : []),
      ];
  }
}

/** The exercises that step, jump or lower the body between its feet. */
function exercises(): readonly IMotionFeatureCase[] {
  const slow = { eccentricDuration: 1.5, bottomPauseDuration: 0.2, concentricDuration: 1.2 } as const;
  const leg = { eccentricDuration: 0.35, bottomPauseDuration: 0, concentricDuration: 0.35 } as const;
  const set = { count: 3, pause: 0.3, tempo: slow } as const;
  const sole: Record<AutoMovieHumanSide, IMotionFeaturePoint> = {
    left: { type: "socket", socket: "soleLeft" }, right: { type: "socket", socket: "soleRight" },
  };
  const lunged = (lead: AutoMovieHumanSide, n: number): IMotionFeaturePromise[] => [
    level(lead, `bottom${n}`),
    bent(`${lead}LowerLeg`, "flexion", [`bottom${n}`], 75, 105),
    bent(`${AutoMovieMotionHumanSide.other(lead)}LowerLeg`, "flexion", [`bottom${n}`], 75, 110),
    { type: "past", point: sole[lead], of: sole[AutoMovieMotionHumanSide.other(lead)], along: AHEAD, during: at(`bottom${n}`), minimum: 0.4 },
    hips(`bottom${n}`, `top${n}`, 0.2),
  ];
  return [
    ...(Object.entries({ quarter: [0.03, 0.2], half: [0.08, 0.35], parallel: [0.25, 0.6] }) as
      [IAutoMovieMotionHumanExercise.Depth, [number, number]][]).map(([depth, [least, most]]) =>
      play(`exercise-squat-${depth}`, AutoMovieMotionHumanWorkout.exercise({ ...set, kind: "squat", depth }), [
        ...BOTTOMS, ...planted("bottom1", "top3"),
        hips("bottom1", "top1", least, most), hips("top1", "bottom2", -most, -least),
        ...(depth === "parallel" ? SIDES.map((side) => level(side, "bottom2")) : []),
        ...SIDES.map((side) => bent(`${side}UpperArm`, "flexion", ["bottom1"], 80, 100)),
      ])),
    ...SIDES.map((side) =>
      play(`exercise-lunge-${side}`, AutoMovieMotionHumanWorkout.exercise({ ...set, kind: "lunge", side, lift: 0.06 }), [
        ...BOTTOMS, ...lunged(side, 1), ...lunged(side, 3),
        foot(side, false, ["concentricStart1", "top1"]),
      ])),
    play("exercise-lunge-alternate", AutoMovieMotionHumanWorkout.exercise({ ...set, kind: "lunge", side: "right", alternate: true, lift: 0.06 }), [
      ...BOTTOMS, ...lunged("right", 1), ...lunged("left", 2), ...lunged("right", 3),
    ]),
    play("exercise-lunge-twist", AutoMovieMotionHumanWorkout.exercise({ ...set, kind: "lungeTwist", side: "right", alternate: true, lift: 0.06 }), [
      ...BOTTOMS, ...lunged("right", 1), ...lunged("left", 2),
      // The hands swing out over the leg ahead, first on one side and then on the other.
      ahead("palmRight", "hipRight", { x: -1, y: 0, z: 0 }, ["bottom1"], 0.1),
      ahead("palmLeft", "hipLeft", { x: 1, y: 0, z: 0 }, ["bottom2"], 0.1),
    ]),
    play("exercise-split-squat", AutoMovieMotionHumanWorkout.exercise({
      ...set, kind: "splitSquat", side: "left", enter: 0.6, release: 0.6, lift: 0.06,
    }), [
      ...BOTTOMS, ...lunged("left", 1), ...lunged("left", 3),
      // The feet keep their places between the repetitions.
      { type: "travel", point: sole.left, from: "bottom1", to: "bottom3", maximum: 0.02 },
      foot("left", true, ["top1", "top2"]),
    ]),
    ...SIDES.map((side) =>
      play(`exercise-high-knees-${side}`, AutoMovieMotionHumanWorkout.exercise({ ...set, tempo: leg, pause: 0.1, kind: "highKnees", side }), [
        ...TOPS,
        ...alternating(side).flatMap(([raised, bottom]) => [
          level(raised, bottom),
          { type: "height", bones: [`${raised}Foot`], during: at(bottom), minimum: 0.15 } as const,
          foot(raised, false, [bottom]), foot(AutoMovieMotionHumanSide.other(raised), true, [bottom]),
          // The other arm comes ahead with the knee.
          ahead(sided("palm", AutoMovieMotionHumanSide.other(raised)), sided("palm", raised), AHEAD, [bottom], 0.2),
        ]),
      ])),
    ...SIDES.map((side) =>
      play(`exercise-butt-kicks-${side}`, AutoMovieMotionHumanWorkout.exercise({ ...set, tempo: leg, pause: 0.1, kind: "buttKicks", side }), [
        ...TOPS,
        ...alternating(side).flatMap(([raised, bottom]) => [
          bent(`${raised}LowerLeg`, "flexion", [bottom], 130 - DEGREES, 130 + DEGREES),
          ahead(sided("knee", raised), sided("heel", raised), AHEAD, [bottom], 0.15),
          foot(AutoMovieMotionHumanSide.other(raised), true, [bottom]),
        ]),
      ])),
    play("exercise-jumping-jack", AutoMovieMotionHumanWorkout.exercise({
      count: 3, pause: 0.5, kind: "jumpingJack", enter: 0.5, flight: 0.18, bounce: 0.5,
      tempo: { eccentricDuration: 0.18, bottomPauseDuration: 0.5, concentricDuration: 0.18 },
    }), [
      ...BOTTOMS,
      ...[1, 2, 3].flatMap((n): IMotionFeaturePromise[] => [
        // Both feet are off the floor halfway through either jump.
        ...([["takeoffOut", "landOut"], ["takeoffIn", "landIn"]] as const).map(([from, to]): IMotionFeaturePromise => ({
          type: "height", bones: ["leftFoot", "rightFoot"], minimum: 0,
          during: { type: "at", instants: [{ type: "share", from: `${from}${n}`, to: `${to}${n}`, share: 0.5 }] },
        })),
        { type: "apart", a: sole.left, b: sole.right, during: at(`bottom${n}`), minimum: 0.4 },
        { type: "apart", a: sole.left, b: sole.right, during: at(`top${n}`), maximum: 0.35 },
        ...SIDES.map((side) => above(sided("palm", side), "crown", [`bottom${n}`], 0)),
        ...SIDES.map((side) => above(sided("shoulder", side), sided("palm", side), [`top${n}`], 0.2)),
      ]),
    ]),
  ];
}

/** What one row of the standing workout shows on its working side. */
interface IRow {
  /** Seconds to the effort, held in it and back; the row's own pace. */
  tempo: readonly [number, number, number];

  /** Seconds between repetitions; 0.3 when absent. */
  pause?: number;

  /** What the effort and the start of a repetition look like. */
  shows(side: AutoMovieHumanSide): readonly IMotionFeaturePromise[];
}

/** The rows that start from the stand or from a hinge. */
type Row = Exclude<AutoMovieMotionHumanWorkout.Standing, AutoMovieMotionHumanWorkout.FloorLift>;

/** Rows whose effort is a lift, so that they go up first. */
const LIFTING: ReadonlySet<Row> = new Set([
  "bentOverRow", "calfRaise", "curl", "frontRaise", "kettlebellSwing", "lateralRaise", "overheadPress", "shrug",
  "tricepsExtension",
] as const);

/** Two repetitions of a row at its own pace, each way in its own seconds. */
function repeated(kind: Row) {
  const { tempo: [out, held, back], pause = 0.3 }: IRow = ROWS[kind];
  return {
    count: 2, enter: 0.8, release: 0.8,
    ...(LIFTING.has(kind)
      ? { pause: held, tempo: { concentricDuration: out, eccentricDuration: back, bottomPauseDuration: pause } }
      : { pause, tempo: { eccentricDuration: out, bottomPauseDuration: held, concentricDuration: back } }),
  } as const;
}

/** The way down and the way up come in the exercise's own order, each in its own seconds. */
function clocked(kind: Row, action: string): readonly IMotionFeaturePromise[] {
  const { tempo } = repeated(kind);
  const on = (event: string): IMotionFeatureCase.Instant => ({ type: "event", subject: "a", action, event });
  return [
    {
      type: "order",
      instants: (LIFTING.has(kind)
        ? ["concentricStart1", "top1", "eccentricStart1", "bottom1", "concentricStart2", "top2", "bottom2", "release"]
        : ["eccentricStart1", "bottom1", "concentricStart1", "top1", "eccentricStart2", "bottom2", "top2", "release"]
      ).map(on),
    },
    lasts(on("eccentricStart1"), on("bottom1"), tempo.eccentricDuration),
    lasts(on("concentricStart1"), on("top1"), tempo.concentricDuration),
  ];
}

function lasts(from: IMotionFeatureCase.Instant, to: IMotionFeatureCase.Instant, seconds: number): IMotionFeaturePromise {
  return { type: "last", from, to, minimum: seconds - FRAME, maximum: seconds + FRAME };
}

/** One frame of a film at 24 a second. */
const FRAME: number = 1 / 24;

/** The rows on both sides where one side works, and once where both do. */
function rows(): readonly IMotionFeatureCase[] {
  return (Object.keys(ROWS) as Row[]).flatMap((kind) =>
    (ONE_SIDED.has(kind) ? SIDES : ["right" as const]).map((side) =>
      play(
        `exercise-row-${kind}${ONE_SIDED.has(kind) ? `-${side}` : ""}`,
        AutoMovieMotionHumanWorkout.workout({ ...repeated(kind), kind, side }),
        [...clocked(kind, "exercise"), ...ROWS[kind].shows(side), { type: "end", base: "standing" }],
      )));
}

const ONE_SIDED: ReadonlySet<Row> = new Set([
  "arabesque", "closedHold", "legSwings", "lowBlock", "risingBlock", "thighTrap", "tricepsStretch",
] as const);

/** A squat to level thighs with its hands kept where the weight is, down and up. */
function weighted(
  hand: (side: AutoMovieHumanSide) => IMotionFeaturePromise,
  deepest: "level" | "hinged",
): readonly IMotionFeaturePromise[] {
  return [
    ...planted("eccentricStart1", "release"),
    ...(deepest === "level"
      ? [hips("bottom1", "top1", 0.25), hips("top1", "bottom2", -1, -0.25), ...SIDES.map((side) => level(side, "bottom1"))]
      : HINGE),
    ...SIDES.map(hand),
  ];
}

/** The hands stay near a place of the trunk through the set. */
function kept(region: AutoMovieHumanoidRegion | "shoulder", within: number) {
  return (side: AutoMovieHumanSide): IMotionFeaturePromise => ({
    type: "apart", a: spot(sided("palm", side)), b: spot(region === "shoulder" ? sided("shoulder", side) : region),
    during: { type: "between", from: "eccentricStart1", to: "release" }, maximum: within,
  });
}

/** The trunk tips over the thighs, the knees stay nearly straight and the hips go back. */
const HINGE: readonly IMotionFeaturePromise[] = [
  { type: "past", point: { type: "joint", bone: "neck" }, of: { type: "joint", bone: "hips" }, along: { x: 0, y: 0, z: 1 }, during: at("bottom1", "bottom2"), minimum: 0.3 },
  { type: "travel", point: { type: "joint", bone: "hips" }, from: "eccentricStart1", to: "bottom1", along: { x: 0, y: 0, z: 1 }, maximum: -0.05 },
  ...(["left", "right"] as const).map((side) => bent(`${side}LowerLeg`, "flexion", ["bottom1", "bottom2"], 5, 30)),
];

const ROWS: Readonly<Record<Row, IRow>> = {
  arabesque: {
    tempo: [1, 0.5, 1],
    shows: (side) => [
      foot(side, false, ["bottom1", "bottom2"]), foot(AutoMovieMotionHumanSide.other(side), true, ["bottom1", "bottom2"]),
      { type: "height", bones: [`${side}Foot`], during: at("bottom1", "bottom2"), minimum: 0.4 },
      ahead(sided("hip", side), sided("heel", side), AHEAD, ["bottom1"], 0.4),
      bent(`${side}LowerLeg`, "flexion", ["bottom1"], -10, 10),
      above(sided("palm", AutoMovieMotionHumanSide.other(side)), "sternum", ["bottom1"], -0.2),
    ],
  },
  armCircles: {
    tempo: [1, 0, 1], pause: 0,
    shows: () => SIDES.flatMap((side): IMotionFeaturePromise[] => {
      const tip = spot(sided("middleTip", side));
      const turn = (share: number): IMotionFeatureCase.Instant => ({ type: "share", from: "eccentricStart1", to: "top1", share });
      const travel = (from: number, to: number, along: IAutoMovieVector3): IMotionFeaturePromise =>
        ({ type: "travel", point: tip, from: turn(from), to: turn(to), along, minimum: 0.25 });
      return [
        // One circle: up in front, over, and down behind, and back to the lowest point.
        travel(0, 0.25, AHEAD), travel(0, 0.25, UP), travel(0.25, 0.5, UP), travel(0.25, 0.5, BEHIND),
        travel(0.5, 0.75, BEHIND), travel(0.5, 0.75, DOWN), travel(0.75, 1, DOWN), travel(0.75, 1, AHEAD),
        { type: "travel", point: tip, from: turn(0), to: turn(1), maximum: 0.05 },
        bent(`${side}LowerArm`, "flexion", ["bottom1", "top1"], 0, 60),
      ];
    }),
  },
  backSquat: { tempo: [1.5, 0.2, 1.2], shows: () => [...weighted(kept("yoke", 0.35), "level"), ...SIDES.map((side) => ahead("sternum", sided("palm", side), AHEAD, ["eccentricStart1"], 0.05))] },
  bentOverRow: {
    tempo: [0.9, 0.2, 1.1],
    shows: () => [
      { type: "travel", point: { type: "joint", bone: "neck" }, from: "top1", to: "bottom1", maximum: 0.05 },
      ...SIDES.flatMap((side) => [
        rises(sided("palm", side), "concentricStart1", "top1", 0.25), rises(sided("palm", side), "top1", "bottom1", -1, -0.25),
        // The elbow passes the back.
        above(sided("elbow", side), "lowerBack", ["top1"], -0.05),
      ]),
    ],
  },
  calfRaise: {
    tempo: [0.8, 0.3, 1],
    shows: () => SIDES.flatMap((side) => [
      rises(sided("heel", side), "concentricStart1", "top1", 0.05), rises(sided("heel", side), "top1", "bottom1", -0.3, -0.05),
      foot(side, true, ["top1", "top2"]), bent(`${side}LowerLeg`, "flexion", ["top1"], -5, 10),
    ]),
  },
  chestStretch: {
    tempo: [1, 1, 1],
    shows: () => [
      ...SIDES.flatMap((side) => [
        ahead("sternum", sided("palm", side), AHEAD, ["bottom1", "bottom2"], 0.25),
        { type: "travel", point: spot(sided("elbow", side)), from: "eccentricStart1", to: "bottom1", along: AHEAD, maximum: -0.1 } as const,
      ]),
      { type: "apart", a: spot("palmLeft"), b: spot("palmRight"), during: at("bottom1"), minimum: 0.5 },
    ],
  },
  chestTrap: {
    tempo: [0.3, 0.2, 0.5],
    shows: () => [
      ahead(sided("knee", "left"), "sternum", AHEAD, ["bottom1", "bottom2"], 0.1), hips("bottom1", "top1", 0.02),
      { type: "apart", a: spot("elbowLeft"), b: spot("elbowRight"), during: at("bottom1"), minimum: 0.6 },
    ],
  },
  closedHold: {
    tempo: [0.8, 1.5, 0.8],
    shows: (side) => {
      const offered = AutoMovieMotionHumanSide.other(side);
      return [
        ahead(sided("palm", side), "sternum", AHEAD, ["bottom1", "concentricStart1"], 0.2),
        ahead(sided("palm", offered), sided("shoulder", offered), offered === "left" ? LEFT : RIGHT, ["bottom1", "concentricStart1"], 0.1),
        above(sided("palm", offered), "sternum", ["bottom1"], 0),
        still(sided("palm", side), "bottom1", "concentricStart1"), still(sided("palm", offered), "bottom1", "concentricStart1"),
      ];
    },
  },
  curl: {
    tempo: [1, 0.2, 1.2],
    shows: () => SIDES.flatMap((side) => [
      { type: "apart", a: spot(sided("palm", side)), b: spot(sided("shoulder", side)), during: at("top1", "top2"), maximum: 0.25 } as const,
      still(sided("elbow", side), "concentricStart1", "top1", 0.08), rises(sided("palm", side), "top1", "bottom1", -1, -0.35),
    ]),
  },
  deadlift: {
    tempo: [1.4, 0.2, 1.4],
    shows: () => [
      ...planted("eccentricStart1", "release"), hips("bottom1", "top1", 0.15),
      ...SIDES.flatMap((side) => [
        // The hands come to the shins with straight arms.
        above(sided("knee", side), sided("palm", side), ["bottom1", "bottom2"], 0.02),
        bent(`${side}LowerArm`, "flexion", ["bottom1", "top1"], -5, 10),
        ahead(sided("palm", side), sided("shin", side), AHEAD, ["bottom1"], -0.1),
      ]),
    ],
  },
  frontRaise: { tempo: [1, 0.2, 1.2], shows: () => SIDES.flatMap((side) => raised(side, AHEAD)) },
  frontSquat: { tempo: [1.5, 0.2, 1.2], shows: () => [...weighted(kept("shoulder", 0.3), "level"), ...SIDES.map((side) => ahead(sided("elbow", side), sided("shoulder", side), AHEAD, ["bottom1", "top1"], 0.1))] },
  gobletSquat: {
    tempo: [1.5, 0.2, 1.2],
    shows: () => [
      ...weighted(kept("sternum", 0.35), "level"),
      { type: "apart", a: spot("palmLeft"), b: spot("palmRight"), during: { type: "between", from: "eccentricStart1", to: "release" }, maximum: 0.25 },
    ],
  },
  goodMorning: { tempo: [1.5, 0.2, 1.3], shows: () => weighted(kept("yoke", 0.35), "hinged") },
  kettlebellSwing: {
    tempo: [0.7, 0, 0.7], pause: 0,
    shows: () => [
      ...planted("concentricStart1", "release"), hips("concentricStart1", "top1", 0.05),
      ...SIDES.flatMap((side) => [
        // From behind the knees to the height of the chest on straight arms.
        ahead(sided("knee", side), sided("palm", side), AHEAD, ["concentricStart1", "bottom1"], 0),
        above(sided("palm", side), "sternum", ["top1", "top2"], -0.15),
        bent(`${side}LowerArm`, "flexion", ["concentricStart1", "top1", "bottom1"], -5, 15),
        rises(sided("palm", side), "top1", "bottom1", -1.5, -0.4),
      ]),
    ],
  },
  lateralRaise: {
    tempo: [1, 0.2, 1.2],
    shows: () => SIDES.flatMap((side) => raised(side, side === "left" ? LEFT : RIGHT)),
  },
  legSwings: {
    tempo: [0.7, 0, 0.7], pause: 0,
    shows: (side) => [
      ahead(sided("hip", side), sided("heel", side), AHEAD, ["eccentricStart1", "top1"], 0.1),
      ahead(sided("heel", side), sided("hip", side), AHEAD, ["bottom1", "bottom2"], 0.4),
      bent(`${side}LowerLeg`, "flexion", ["bottom1", "top1"], 0, 15),
      { type: "contact", part: side === "left" ? "leftFoot" : "rightFoot", kind: "plant", open: false, during: { type: "between", from: "bottom1", to: "bottom2" } },
      foot(AutoMovieMotionHumanSide.other(side), true, ["bottom1", "top1", "bottom2"]),
      foot(side, true, [{ type: "film", bound: "end" }]),
    ],
  },
  lowBlock: {
    tempo: [0.4, 0.4, 0.5],
    shows: (side) => {
      const other = AutoMovieMotionHumanSide.other(side);
      return [
        // From the other shoulder down over the front of the thigh.
        { type: "apart", a: spot(sided("wrist", side)), b: spot(sided("shoulder", other)), during: at("eccentricStart1", "top1"), maximum: 0.35 },
        rises(sided("wrist", side), "eccentricStart1", "bottom1", -1.2, -0.3),
        ahead(sided("wrist", side), sided("hip", side), AHEAD, ["bottom1", "bottom2"], 0.15),
        { type: "apart", a: spot(sided("wrist", other)), b: spot(sided("hip", other)), during: at("bottom1", "bottom2"), maximum: 0.35 },
      ];
    },
  },
  overheadPress: {
    tempo: [1, 0.2, 1.2],
    shows: () => SIDES.flatMap((side) => [
      { type: "apart", a: spot(sided("palm", side)), b: spot(sided("shoulder", side)), during: at("concentricStart1", "bottom1"), maximum: 0.3 } as const,
      ...stretchedUp(side, ["top1", "top2"]), rises(sided("palm", side), "top1", "bottom1", -1, -0.35),
    ]),
  },
  risingBlock: {
    tempo: [0.4, 0.4, 0.5],
    shows: (side) => {
      const other = AutoMovieMotionHumanSide.other(side);
      return [
        { type: "apart", a: spot(sided("wrist", side)), b: spot(sided("hip", side)), during: at("eccentricStart1", "top1"), maximum: 0.35 },
        above(sided("wrist", side), "forehead", ["bottom1", "bottom2"], 0), ahead(sided("wrist", side), "forehead", AHEAD, ["bottom1"], 0.05),
        // The forearm slants: its elbow stays lower and to its own side.
        above(sided("wrist", side), sided("elbow", side), ["bottom1"], 0.03),
        { type: "apart", a: spot(sided("wrist", other)), b: spot(sided("hip", other)), during: at("bottom1", "bottom2"), maximum: 0.35 },
      ];
    },
  },
  romanianDeadlift: {
    tempo: [1.5, 0.2, 1.3],
    shows: () => [
      ...planted("eccentricStart1", "release"), ...HINGE,
      ...SIDES.map((side) => above(sided("hip", side), sided("palm", side), ["bottom1", "bottom2"], 0.2)),
    ],
  },
  shrug: {
    tempo: [0.5, 0.3, 0.6],
    shows: () => SIDES.flatMap((side) => [
      rises(sided("shoulder", side), "concentricStart1", "top1", 0.02), rises(sided("shoulder", side), "top1", "bottom1", -0.2, -0.02),
      bent(`${side}LowerArm`, "flexion", ["top1", "bottom1"], -5, 10),
    ]),
  },
  streetRock: {
    tempo: [0.4, 0, 0.4], pause: 0,
    shows: () => [
      ...planted("eccentricStart1", "release"), hips("eccentricStart1", "bottom1", 0.005), hips("bottom1", "top1", -0.2, -0.005),
      { type: "bend", bone: "chest", axis: "twist", during: at("eccentricStart1", "top1"), minimum: 15 - DEGREES },
      { type: "bend", bone: "chest", axis: "twist", during: at("bottom1", "bottom2"), maximum: -15 + DEGREES },
    ],
  },
  thighTrap: {
    tempo: [0.4, 0.2, 0.5],
    shows: (side) => [
      level(side, "bottom1"), level(side, "bottom2"), foot(side, false, ["bottom1"]), foot(side, true, ["top1"]),
      foot(AutoMovieMotionHumanSide.other(side), true, ["bottom1", "bottom2"]),
    ],
  },
  tricepsExtension: {
    tempo: [1, 0.2, 1.2],
    shows: () => SIDES.flatMap((side) => [
      // The forearm folds behind the head under an upper arm that stays up.
      ahead("headBack", sided("palm", side), AHEAD, ["concentricStart1", "bottom1"], 0),
      above(sided("elbow", side), "crown", ["concentricStart1", "top1", "bottom1"], -0.1),
      ...stretchedUp(side, ["top1", "top2"]), rises(sided("palm", side), "top1", "bottom1", -0.8, -0.2),
    ]),
  },
  tricepsStretch: {
    tempo: [1, 1.5, 1],
    shows: (side) => [
      { type: "meet", a: spot(sided("palm", side)), b: spot("upperBack"), during: { type: "between", from: "bottom1", to: "concentricStart1" }, flat: true },
      { type: "meet", a: spot(sided("palm", AutoMovieMotionHumanSide.other(side))), b: spot(sided("elbow", side)), during: { type: "between", from: "bottom1", to: "concentricStart1" } },
      above(sided("elbow", side), "nape", ["bottom1"], 0.1),
    ],
  },
};

/** The two lifts that start with the weight on the floor. */
const FLOOR_LIFTS: readonly AutoMovieMotionHumanWorkout.FloorLift[] = ["powerClean", "snatch"];

const FLOOR_LIFT = {
  count: 1, pause: 0.6, enter: 1.2, release: 1,
  tempo: { concentricDuration: 2.4, eccentricDuration: 1.8, bottomPauseDuration: 0.3 },
} as const;

/** Metres from the floor to a bar between full discs. */
const ON_FLOOR = 0.225;

/**
 * The phases of a clean or a snatch, judged by the height of what the hands hold.
 *
 * The trunk keeps its slope from the floor to the knees, the knees come back under the bar,
 * the whole body stretches, both feet are off the floor as it drops under the bar, they land
 * a little wider, and it stands up and lowers the bar over the thighs.
 *
 * @param kind The lift.
 * @param held What each hand holds, or the palm itself.
 * @param action The action whose instants are read.
 */
function liftedFromFloor(
  kind: AutoMovieMotionHumanWorkout.FloorLift, held: (side: AutoMovieHumanSide) => IMotionFeaturePoint, action: string,
): readonly IMotionFeaturePromise[] {
  const on = (event: string): IMotionFeatureCase.Instant => ({ type: "event", subject: "a", action, event });
  const over = (
    of: (side: AutoMovieHumanSide) => IMotionFeaturePoint, instants: readonly string[], minimum: number, maximum: number,
  ): readonly IMotionFeaturePromise[] => SIDES.map((side) => ({
    type: "past", point: held(side), of: of(side), along: UP, during: at(...instants.map(on)), minimum, maximum,
  }));
  const region = (name: "knee" | "hip" | "shoulder") => (side: AutoMovieHumanSide) => spot(sided(name, side));
  const sloped = (instant: string, minimum: number, maximum: number): IMotionFeaturePromise => ({
    type: "past", as: "share", point: { type: "joint", bone: "neck" }, of: { type: "joint", bone: "hips" },
    along: AHEAD, during: at(on(instant)), minimum, maximum,
  });
  const sole = (side: AutoMovieHumanSide): IMotionFeaturePoint => ({ type: "socket", socket: sided("sole", side) });
  return [
    {
      type: "order",
      instants: [
        "concentricStart1", "pulled1", "power1", "extended1", "received1", "caught1", "top1", "eccentricStart1", "lowered1",
        "bottom1", "release",
      ].map(on),
    },
    lasts(on("eccentricStart1"), on("bottom1"), FLOOR_LIFT.tempo.eccentricDuration),
    // From under the knees, past them, up the thighs, and there again on the way down.
    ...over(region("knee"), ["concentricStart1", "bottom1"], -0.5, -0.1),
    ...over(region("knee"), ["pulled1"], -0.15, 0.2),
    ...over(region("hip"), ["power1", "lowered1"], -0.4, 0.1),
    ...(kind === "powerClean"
      ? over(region("shoulder"), ["caught1", "top1"], -0.15, 0.15)
      : [
        ...over(() => spot("crown"), ["caught1", "top1"], 0.15, 0.8),
        ...SIDES.map((side) => bent(`${side}LowerArm`, "flexion", [on("caught1"), on("top1")], -5, 15)),
      ]),
    // The trunk stays over the bar until the knees are passed, then comes upright.
    sloped("concentricStart1", 0.8, 1), sloped("pulled1", 0.8, 1), sloped("extended1", -0.3, 0.2),
    ...SIDES.flatMap((side): IMotionFeaturePromise[] => [
      { type: "bend", bone: `${side}LowerLeg`, axis: "flexion", since: on("pulled1"), during: at(on("power1")), minimum: 10 },
      bent(`${side}LowerLeg`, "flexion", [on("extended1")], -5, 15),
      { type: "travel", measure: "height", point: spot(sided("heel", side)), from: on("pulled1"), to: on("extended1"), minimum: 0.03 },
      foot(side, true, ["concentricStart1", "pulled1", "caught1", "top1", "bottom1"].map(on)),
      { type: "travel", point: sole(side), from: on("pulled1"), to: on("caught1"), along: side === "left" ? LEFT : RIGHT, minimum: 0.01, maximum: 0.25 },
    ]),
    {
      type: "height", bones: ["leftFoot", "rightFoot"], minimum: 0,
      during: at({ type: "share", from: on("extended1"), to: on("received1"), share: 0.5 }),
    },
    hips(on("concentricStart1"), on("extended1"), 0.15), hips(on("extended1"), on("caught1"), -1, -0.03),
    // A clean is caught in a quarter squat, a snatch taken down into a full one.
    ...(kind === "powerClean" ? [hips(on("caught1"), on("top1"), 0.03, 0.25)] : [hips(on("caught1"), on("top1"), 0.25)]),
  ];
}

function dumbbell(id: string, hand: AutoMovieHumanSide): IAutoMovieMotionPerformance.IProp {
  return socialActCase.inHand(id, AutoMovieArchetypeDumbbell.create({
    location: here(), id, kind: "fixed", handle: 0.13, diameter: 0.034, squat: 0.9, mass: 4,
  }, 1), hand, "grip");
}

/** A hand's grip stays on a site of the weight. */
function gripped(hand: AutoMovieHumanSide, prop: string, site: string, during: IMotionFeatureCase.Span): IMotionFeaturePromise {
  return { type: "meet", a: { type: "socket", socket: sided("grip", hand) }, b: { type: "site", prop, site }, during };
}

const THROUGH: IMotionFeatureCase.Span = {
  type: "between", from: { type: "film", bound: "start" }, to: { type: "film", bound: "end" },
};

/** A dumbbell held from the first second stays in the hand and goes where the row takes it. */
function oneHand(): readonly IMotionFeatureCase[] {
  const kinds = ["bentOverRow", "curl", "frontRaise", "lateralRaise", "shrug", "tricepsExtension", "kettlebellSwing"] as const;
  return kinds.map((kind, i) => {
    const hand: AutoMovieHumanSide = i % 2 === 0 ? "right" : "left";
    return {
      ...play(`exercise-load-${kind}`, AutoMovieMotionHumanWorkout.workout({
        ...repeated(kind), kind, load: { prop: "dumbbell", hand },
      }), [
        gripped(hand, "dumbbell", "grip", THROUGH),
        ...clocked(kind, "exercise"), ...ROWS[kind].shows(hand),
        { type: "end", base: "standing" },
      ]),
      props: [dumbbell("dumbbell", hand)],
    };
  });
}

/** A pair of dumbbells, one held in each hand from the first second. */
function eachHand(): readonly IMotionFeatureCase[] {
  const kinds = [
    "calfRaise", "curl", "deadlift", "lateralRaise", "overheadPress", "romanianDeadlift", "shrug",
  ] as const;
  return kinds.map((kind) => ({
    ...play(`exercise-pair-${kind}`, AutoMovieMotionHumanWorkout.workout({
      ...repeated(kind), kind, load: { props: { left: "dumbbellLeft", right: "dumbbellRight" } },
    }), [
      ...SIDES.map((side) => gripped(side, side === "left" ? "dumbbellLeft" : "dumbbellRight", "grip", THROUGH)),
      ...clocked(kind, "exercise"), ...ROWS[kind].shows("right"),
      { type: "end", base: "standing" },
    ]),
    props: [dumbbell("dumbbellLeft", "left"), dumbbell("dumbbellRight", "right")],
  }));
}

/** One weight in both hands: a barbell, or a kettlebell by its bar or its horns. */
function bothHands(): readonly IMotionFeatureCase[] {
  const bar = AutoMovieArchetypeBarbell.create({
    location: here(), id: "weight", kind: "mens", grip: 0.6, hand: 0.1, load: 20, disc: 0.45, stack: 0.065,
  }, 1);
  const bell = AutoMovieArchetypeKettlebell.create({
    location: here(), id: "weight", kind: "competition", diameter: 0.21, window: 0.2,
  }, 1);
  const by = { left: "gripLeft", right: "gripRight" } as const;
  const horns = { left: "hornLeft", right: "hornRight" } as const;
  const barbells = [
    "backSquat", "bentOverRow", "curl", "deadlift", "frontRaise", "frontSquat", "goodMorning", "overheadPress",
    "romanianDeadlift", "shrug", "tricepsExtension",
  ] as const;
  const rest = (side: AutoMovieHumanSide): IMotionFeaturePoint => ({ type: "site", prop: "weight", site: by[side] });
  const level: IMotionFeaturePromise = {
    type: "past", point: rest("left"), of: rest("right"), along: UP, during: PLAYED, minimum: -0.02, maximum: 0.02,
  };
  return [
    ...barbells.map((kind) => taken(
      `exercise-bar-${kind}`, bar, 0.9, by,
      AutoMovieMotionHumanWorkout.workout({ ...repeated(kind), kind, load: { prop: "weight", grips: by } }),
      [
        level, ...clocked(kind, "exercise"), ...ROWS[kind].shows("right"),
        // The discs of a deadlift come down to the floor and leave it.
        ...(kind === "deadlift" ? onFloor(rest, ["bottom1", "concentricStart1", "bottom2"]) : []),
      ],
    )),
    ...FLOOR_LIFTS.map((kind) => taken(
      `exercise-bar-${kind}`, bar, 0.9, by,
      AutoMovieMotionHumanWorkout.workout({ ...FLOOR_LIFT, kind, load: { prop: "weight", grips: by } }),
      [level, ...liftedFromFloor(kind, rest, "exercise"), ...onFloor(rest, ["concentricStart1", "bottom1", "release"])],
    )),
    taken(
      "exercise-bell-kettlebellSwing", bell, 0.65, by,
      AutoMovieMotionHumanWorkout.workout({ ...repeated("kettlebellSwing"), kind: "kettlebellSwing", load: { prop: "weight", grips: by } }),
      [...clocked("kettlebellSwing", "exercise"), ...ROWS.kettlebellSwing.shows("right")],
    ),
    taken(
      "exercise-bell-gobletSquat", bell, 0.65, horns,
      AutoMovieMotionHumanWorkout.workout({ ...repeated("gobletSquat"), kind: "gobletSquat", load: { prop: "weight", grips: horns } }),
      [...clocked("gobletSquat", "exercise"), ...ROWS.gobletSquat.shows("right")],
    ),
  ];
}

/** The grips are as high as a full disc holds them. */
function onFloor(
  grip: (side: AutoMovieHumanSide) => IMotionFeaturePoint, instants: readonly string[],
): readonly IMotionFeaturePromise[] {
  return SIDES.map((side) => ({
    type: "past", point: grip(side), of: { type: "world", point: { x: 0, y: ON_FLOOR, z: 0 } }, along: UP,
    during: at(...instants), minimum: -0.03, maximum: 0.03,
  }));
}

/** From the first to the last second of the exercise itself. */
const PLAYED: IMotionFeatureCase.Span = {
  type: "between",
  from: { type: "event", subject: "a", action: "exercise", event: "start" },
  to: { type: "event", subject: "a", action: "exercise", event: "end" },
};

/**
 * The performer takes the weight with one hand and then the other before the exercise, and
 * keeps both hands on it.
 *
 * @param height Metres from the floor to the weight's own origin, before the hands.
 */
function taken(
  name: string, weight: Parameters<typeof socialActCase.loose>[1], height: number,
  grips: Readonly<Record<AutoMovieHumanSide, string>>,
  action: IAutoMovieMotionHumanPlay, promises: readonly IMotionFeaturePromise[],
): IMotionFeatureCase {
  const take = (hand: AutoMovieHumanSide): IAutoMovieMotionHumanPlay =>
    AutoMovieMotionHumanHandling.pickUp({ prop: "weight", handle: grips[hand], hand, lift: 0, reach: 0.45 });
  return {
    name, location: here(), performers: [PERFORMER],
    props: [socialActCase.loose("weight", weight, socialActCase.at(0, height, 0.28))],
    composition: AutoMovieMotionHumanChain.subject("a")
      .play({ id: "takeLeft", location: here(), ...take("left") })
      .play({ id: "takeRight", location: here(), ...take("right") })
      .play({ id: "exercise", location: here(), ...action }),
    promises: [
      ...SIDES.map((side) => gripped(side, "weight", grips[side], PLAYED)),
      ...promises,
      { type: "end", base: "standing" },
    ],
  };
}

/** The back slides down a wall to square knees, stays on it and comes up again. */
function wallSit(): IMotionFeatureCase {
  const held: IMotionFeatureCase.Span = { type: "between", from: "seated", to: "release" };
  return {
    ...play("exercise-wall-sit", AutoMovieMotionHumanWorkout.workout({
      kind: "wallSit", on: { kind: "prop", subject: "wall", point: "face" }, lower: 1, hold: 2, rise: 1,
    }), [
      { type: "last", from: "seated", to: "release", minimum: 2 },
      { type: "contact", part: "back", with: "wall", open: true, during: held },
      hips("start", "seated", -1, -0.25), hips("release", { type: "film", bound: "end" }, 0.25),
      ...SIDES.flatMap((side) => [level(side, "seated"), bent(`${side}LowerLeg`, "flexion", ["seated"], 80, 100)]),
      { type: "end", base: "standing" },
    ]),
    // The feet stand a thigh and more ahead of the wall behind.
    props: [socialActCase.fixture("wall", AutoMovieArchetypeWall.create({
      location: here(), kind: "full", height: 2.4, length: 1.6, thickness: 0.12, mass: 200,
    }), socialActCase.at(0, 0, -0.56))],
  };
}

/** An arm comes level, straight, on its way out along a direction, and sinks again. */
function raised(side: AutoMovieHumanSide, along: IAutoMovieVector3): readonly IMotionFeaturePromise[] {
  return [
    above(sided("palm", side), sided("shoulder", side), ["top1", "top2"], -0.12),
    above(sided("shoulder", side), sided("palm", side), ["top1", "top2"], -0.12),
    ahead(sided("palm", side), sided("shoulder", side), along, ["top1", "top2"], 0.4),
    bent(`${side}LowerArm`, "flexion", ["top1"], 0, 20),
    rises(sided("palm", side), "top1", "bottom1", -1.2, -0.4),
  ];
}

/** A straight arm overhead. */
function stretchedUp(side: AutoMovieHumanSide, instants: readonly string[]): readonly IMotionFeaturePromise[] {
  return [
    above(sided("palm", side), "crown", instants, 0.2),
    bent(`${side}LowerArm`, "flexion", instants, -5, 15),
  ];
}

/** One exercise of the one person, standing at the origin and facing +Z. */
function play(
  name: string,
  action: IAutoMovieMotionHumanPlay,
  promises: readonly IMotionFeaturePromise[],
): IMotionFeatureCase {
  return {
    name, location: here(), performers: [PERFORMER],
    composition: AutoMovieMotionHumanChain.subject("a").play({ id: "exercise", location: here(), ...action }),
    promises,
  };
}

/** The legs in the order they rise, each with the instant it is highest. */
function alternating(side: AutoMovieHumanSide): readonly (readonly [AutoMovieHumanSide, string])[] {
  return [[side, "top1"], [AutoMovieMotionHumanSide.other(side), "top2"], [side, "top3"]];
}

function spot(region: AutoMovieHumanoidRegion): IMotionFeaturePoint {
  return { type: "region", region };
}

function at(...instants: readonly IMotionFeatureCase.Instant[]): IMotionFeatureCase.IAt {
  return { type: "at", instants };
}

function bent(
  bone: AutoMovieHumanoidBone, axis: IMotionFeaturePromise.IBend["axis"], instants: readonly IMotionFeatureCase.Instant[],
  minimum: number, maximum: number,
): IMotionFeaturePromise {
  return { type: "bend", bone, axis, during: at(...instants), minimum, maximum };
}

/** The thigh lies level: its knee is no more than a hand's breadth above or below the hip. */
function level(side: AutoMovieHumanSide, instant: string): IMotionFeaturePromise {
  return {
    type: "past", point: { type: "joint", bone: `${side}LowerLeg` }, of: { type: "joint", bone: `${side}UpperLeg` },
    along: UP, during: at(instant), minimum: -0.1, maximum: 0.1,
  };
}

/** The hips rise between two instants; they fall below 0. */
function hips(from: IMotionFeatureCase.Instant, to: IMotionFeatureCase.Instant, minimum: number, maximum?: number): IMotionFeaturePromise {
  return {
    type: "travel", measure: "height", point: { type: "joint", bone: "hips" }, from, to, minimum,
    ...(maximum === undefined ? {} : { maximum }),
  };
}

function rises(
  region: AutoMovieHumanoidRegion, from: string, to: string, minimum: number, maximum?: number,
): IMotionFeaturePromise {
  return {
    type: "travel", measure: "height", point: spot(region), from, to, minimum,
    ...(maximum === undefined ? {} : { maximum }),
  };
}

function ahead(
  point: AutoMovieHumanoidRegion, of: AutoMovieHumanoidRegion, along: IAutoMovieVector3,
  instants: readonly string[], minimum: number,
): IMotionFeaturePromise {
  return { type: "past", point: spot(point), of: spot(of), along, during: at(...instants), minimum };
}

function above(
  point: AutoMovieHumanoidRegion, of: AutoMovieHumanoidRegion, instants: readonly string[], minimum: number,
): IMotionFeaturePromise {
  return ahead(point, of, UP, instants, minimum);
}

function still(region: AutoMovieHumanoidRegion, from: string, to: IMotionFeatureCase.Instant, maximum: number = 0.03): IMotionFeaturePromise {
  return { type: "travel", point: spot(region), from, to, maximum };
}

function foot(
  side: AutoMovieHumanSide, open: boolean, instants: readonly IMotionFeatureCase.Instant[],
): IMotionFeaturePromise {
  return { type: "contact", part: side === "left" ? "leftFoot" : "rightFoot", kind: "plant", open, during: at(...instants) };
}

/** Both soles stay where they stand. */
function planted(from: string, to: string): readonly IMotionFeaturePromise[] {
  return SIDES.flatMap((side): IMotionFeaturePromise[] => [
    { type: "contact", part: side === "left" ? "leftFoot" : "rightFoot", kind: "plant", open: true, during: { type: "between", from, to } },
    { type: "travel", point: { type: "socket", socket: sided("sole", side) }, from, to, maximum: 0.02 },
  ]);
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const DOWN: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };
const AHEAD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
const BEHIND: IAutoMovieVector3 = { x: 0, y: 0, z: -1 };
const LEFT: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const RIGHT: IAutoMovieVector3 = { x: -1, y: 0, z: 0 };
const DEGREES: number = AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT_ANGLE;

/** The three repetitions come in turn, and the set ends standing. */
const BOTTOMS: readonly IMotionFeaturePromise[] = [
  { type: "order", instants: ["bottom1", "bottom2", "bottom3"] },
  { type: "end", base: "standing" },
];

/** The same three where a leg rises first and is up at the top. */
const TOPS: readonly IMotionFeaturePromise[] = [
  { type: "order", instants: ["top1", "bottom1", "top2", "bottom2", "top3"] },
  { type: "end", base: "standing" },
];

/** The one person, standing at the origin. */
const PERFORMER: IMotionFeatureCase.IPerformer = { subject: "a", body: "m-average" };
