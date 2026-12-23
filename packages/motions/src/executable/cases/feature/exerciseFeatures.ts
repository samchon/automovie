import { AutoMovieArchetypeDumbbell, AutoMovieArchetypeWall } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanExercise,
  IAutoMovieMotionHumanPlay,
  IAutoMovieVector3,
} from "@automovie/interface";

import { sided } from "../../../internal/social-act/sided";
import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanWorkout } from "../../../templates/activity/exercise/AutoMovieMotionHumanWorkout";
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
    // A weight keeps to the hand through the set.
    ...loads(),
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
          { type: "end", base: "standing" },
        ],
      }),
    ),
    {
      name: "exercise-mountain-pose",
      location: here(),
      performers: [PERFORMER],
      get composition() {
        if (stage.mountainHold === undefined)
          throw new MissingMotionFeatureInput("Mountain pose requires an authored hold in seconds.");
        return AutoMovieMotionHumanChain.subject("a").play({
          id: "mountainPose",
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
        { type: "end", base: "standing" },
      ],
    },
  ];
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
        ...BOTTOMS,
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
        ...BOTTOMS,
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
  /** Seconds out, held and back; the row's own pace. */
  tempo: readonly [number, number, number];

  /** Seconds between repetitions; 0.3 when absent. */
  pause?: number;

  /** What the effort and the start of a repetition look like. */
  shows(side: AutoMovieHumanSide): readonly IMotionFeaturePromise[];
}

/** The rows on both sides where one side works, and once where both do. */
function rows(): readonly IMotionFeatureCase[] {
  return (Object.keys(ROWS) as AutoMovieMotionHumanWorkout.Standing[]).flatMap((kind) => {
    const { tempo: [out, held, back], pause = 0.3, shows }: IRow = ROWS[kind];
    return (ONE_SIDED.has(kind) ? SIDES : ["right" as const]).map((side) =>
      play(`exercise-row-${kind}${ONE_SIDED.has(kind) ? `-${side}` : ""}`, AutoMovieMotionHumanWorkout.workout({
        kind, side, count: 2, pause, enter: 0.8, release: 0.8,
        tempo: { eccentricDuration: out, bottomPauseDuration: held, concentricDuration: back },
      }), [
        { type: "order", instants: ["eccentricStart1", "bottom1", "top1", "bottom2", "top2", "release"] },
        ...shows(side),
        { type: "end", base: "standing" },
      ]));
  });
}

const ONE_SIDED: ReadonlySet<AutoMovieMotionHumanWorkout.Standing> = new Set([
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

const ROWS: Readonly<Record<AutoMovieMotionHumanWorkout.Standing, IRow>> = {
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
      { type: "travel", point: { type: "joint", bone: "neck" }, from: "bottom1", to: "top1", maximum: 0.05 },
      ...SIDES.flatMap((side) => [
        rises(sided("palm", side), "eccentricStart1", "bottom1", 0.25), rises(sided("palm", side), "bottom1", "top1", -1, -0.25),
        // The elbow passes the back.
        above(sided("elbow", side), "lowerBack", ["bottom1"], -0.05),
      ]),
    ],
  },
  calfRaise: {
    tempo: [0.8, 0.3, 1],
    shows: () => SIDES.flatMap((side) => [
      rises(sided("heel", side), "eccentricStart1", "bottom1", 0.05), rises(sided("heel", side), "bottom1", "top1", -0.3, -0.05),
      foot(side, true, ["bottom1", "bottom2"]), bent(`${side}LowerLeg`, "flexion", ["bottom1"], -5, 10),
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
      { type: "apart", a: spot(sided("palm", side)), b: spot(sided("shoulder", side)), during: at("bottom1", "bottom2"), maximum: 0.25 } as const,
      still(sided("elbow", side), "eccentricStart1", "bottom1", 0.08), rises(sided("palm", side), "bottom1", "top1", -1, -0.35),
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
      ...planted("eccentricStart1", "release"), hips("eccentricStart1", "bottom1", 0.05),
      ...SIDES.flatMap((side) => [
        // From behind the knees to the height of the chest on straight arms.
        ahead(sided("knee", side), sided("palm", side), AHEAD, ["eccentricStart1", "top1"], 0),
        above(sided("palm", side), "sternum", ["bottom1", "bottom2"], -0.15),
        bent(`${side}LowerArm`, "flexion", ["eccentricStart1", "bottom1", "top1"], -5, 15),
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
      { type: "apart", a: spot(sided("palm", side)), b: spot(sided("shoulder", side)), during: at("eccentricStart1", "top1"), maximum: 0.3 } as const,
      ...stretchedUp(side, ["bottom1", "bottom2"]),
    ]),
  },
  powerClean: {
    tempo: [1.1, 0.4, 1.6],
    shows: () => [
      ...planted("eccentricStart1", "release"),
      // Up through a full extension that stands taller than the catch.
      hips("eccentricStart1", "rising1Passed1", 0.15), hips("bottom1", "rising1Passed1", 0.02),
      ...SIDES.flatMap((side) => [
        above(sided("knee", side), sided("palm", side), ["eccentricStart1", "top1"], 0.02),
        { type: "apart", a: spot(sided("palm", side)), b: spot(sided("shoulder", side)), during: at("bottom1", "bottom2"), maximum: 0.3 } as const,
        ahead(sided("elbow", side), sided("shoulder", side), AHEAD, ["bottom1"], 0.1),
      ]),
    ],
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
      rises(sided("shoulder", side), "eccentricStart1", "bottom1", 0.02), rises(sided("shoulder", side), "bottom1", "top1", -0.2, -0.02),
      bent(`${side}LowerArm`, "flexion", ["bottom1", "top1"], -5, 10),
    ]),
  },
  snatch: {
    tempo: [1.2, 0.5, 2],
    shows: () => [
      ...planted("eccentricStart1", "release"), hips("eccentricStart1", "rising1Passed1", 0.15), hips("rising1Passed1", "bottom1", -1, -0.2),
      ...SIDES.flatMap((side) => [
        above(sided("knee", side), sided("palm", side), ["eccentricStart1", "top1"], 0.02), ...stretchedUp(side, ["bottom1", "bottom2"]),
      ]),
    ],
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
      ahead("headBack", sided("palm", side), AHEAD, ["eccentricStart1", "top1"], 0),
      above(sided("elbow", side), "crown", ["eccentricStart1", "bottom1", "top1"], -0.1),
      ...stretchedUp(side, ["bottom1", "bottom2"]),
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

/** A dumbbell held from the first second stays in the hand and goes where the row takes it. */
function loads(): readonly IMotionFeatureCase[] {
  const kinds: readonly AutoMovieMotionHumanWorkout.SingleHandLoad[] = [
    "bentOverRow", "curl", "frontRaise", "lateralRaise", "shrug", "tricepsExtension",
  ];
  return kinds.map((kind, i) => {
    const hand: AutoMovieHumanSide = i % 2 === 0 ? "right" : "left";
    const { tempo: [out, held, back], shows }: IRow = ROWS[kind];
    return {
      ...play(`exercise-load-${kind}`, AutoMovieMotionHumanWorkout.workout({
        kind, count: 2, pause: 0.3, enter: 0.8, release: 0.8, load: { prop: "dumbbell", hand },
        tempo: { eccentricDuration: out, bottomPauseDuration: held, concentricDuration: back },
      }), [
        {
          type: "meet", a: { type: "socket", socket: hand === "left" ? "gripLeft" : "gripRight" },
          b: { type: "site", prop: "dumbbell", site: "grip" },
          during: { type: "between", from: "eccentricStart1", to: "release" },
        },
        ...shows(hand),
        { type: "end", base: "standing" },
      ]),
      props: [socialActCase.inHand("dumbbell", AutoMovieArchetypeDumbbell.create({
        location: here(), id: "dumbbell", kind: "fixed", handle: 0.13, diameter: 0.034, squat: 0.9, mass: 4,
      }, 1), hand, "grip")],
    };
  });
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
    above(sided("palm", side), sided("shoulder", side), ["bottom1", "bottom2"], -0.12),
    above(sided("shoulder", side), sided("palm", side), ["bottom1", "bottom2"], -0.12),
    ahead(sided("palm", side), sided("shoulder", side), along, ["bottom1", "bottom2"], 0.4),
    bent(`${side}LowerArm`, "flexion", ["bottom1"], 0, 20),
    rises(sided("palm", side), "bottom1", "top1", -1.2, -0.4),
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
  return [[side, "bottom1"], [AutoMovieMotionHumanSide.other(side), "bottom2"], [side, "bottom3"]];
}

function spot(region: AutoMovieHumanoidRegion): IMotionFeaturePoint {
  return { type: "region", region };
}

function at(...instants: readonly IMotionFeatureCase.Instant[]): IMotionFeatureCase.IAt {
  return { type: "at", instants };
}

function bent(
  bone: AutoMovieHumanoidBone, axis: IMotionFeaturePromise.IBend["axis"], instants: readonly string[],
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

function still(region: AutoMovieHumanoidRegion, from: string, to: string, maximum: number = 0.03): IMotionFeaturePromise {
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

/** The one person, standing at the origin. */
const PERFORMER: IMotionFeatureCase.IPerformer = { subject: "a", body: "m-average" };
