import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type { IAutoMovieMotionHumanExercise } from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanWorkout } from "../../../templates/activity/exercise/AutoMovieMotionHumanWorkout";
import { MissingMotionFeatureInput } from "./MissingMotionFeatureInput";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

interface IExerciseStage {
  mountainHold?: number;
  squat?: Omit<AutoMovieMotionHumanWorkout.IRepetition, "count">;
  rows?: Partial<Record<(typeof ROWS)[number], Omit<AutoMovieMotionHumanWorkout.IStanding, "kind" | "count">>>;
  stepTouch?: Omit<AutoMovieMotionHumanWorkout.IDanceSteps, "kind" | "bpm">;
  boxStep?: Omit<AutoMovieMotionHumanWorkout.IDanceSteps, "kind" | "bpm">;
  bounce?: Omit<AutoMovieMotionHumanWorkout.IDancePlanted, "kind" | "bpm" | "excursion">;
  sway?: Omit<AutoMovieMotionHumanWorkout.IDancePlanted, "kind" | "bpm" | "excursion">;
}

/**
 * A standing exercise reaches the bottom of each of its three repetitions in
 * turn and ends standing.
 */
export function exerciseFeatures(stage: IExerciseStage = {}): readonly IMotionFeatureCase[] {
  return [
    ...KINDS.map(
      (kind): IMotionFeatureCase => ({
        name: `exercise-${kind}`,
        location: { file: "packages/motions/src/executable/cases/feature/exerciseFeatures.ts", line: 28, column: 9 },
        performers: [PERFORMER],
        get composition() {
          if (kind !== "squat") throw new Error(`No retained exercise declaration for ${kind}.`);
          if (!stage.squat) throw new MissingMotionFeatureInput("Missing squat tempo, pause and body shapes.");
          return AutoMovieMotionHumanChain.subject("a").play({
            id: "exercise",
            location: { file: "packages/motions/src/executable/cases/feature/exerciseFeatures.ts", line: 35, column: 13 },
            ...AutoMovieMotionHumanWorkout.exercise({ ...stage.squat, kind, count: 3 }),
          });
        },
        promises: [
          { type: "order", instants: ["bottom1", "bottom2", "bottom3"] },
          ...observe(kind),
          { type: "end", base: "standing" },
        ],
      }),
    ),
    ...ROWS.map(
      (kind): IMotionFeatureCase => ({
        name: `exercise-row-${kind}`,
        location: { file: "packages/motions/src/executable/cases/feature/exerciseFeatures.ts", line: 49, column: 9 },
        performers: [PERFORMER],
        get composition() {
          const row = stage.rows?.[kind];
          if (!row) throw new MissingMotionFeatureInput(`Missing ${kind} tempo, pause and body shapes.`);
          if ((kind === "arabesque" || kind === "legSwings") && !row.side)
            throw new MissingMotionFeatureInput(`Missing ${kind} working side.`);
          return AutoMovieMotionHumanChain.subject("a").play({
            id: "workout",
            location: { file: "packages/motions/src/executable/cases/feature/exerciseFeatures.ts", line: 58, column: 13 },
            ...AutoMovieMotionHumanWorkout.workout({ ...row, kind, count: 2 }),
          });
        },
        promises: [
          { type: "order", instants: ["bottom1", "top1", "bottom2", "top2"] },
          // The squats and the lifts from the floor bring the hips down and
          // press them back up; the other rows state no such movement.
          ...(LOWERING.includes(kind) ? [1, 2] : []).map(
            (i): IMotionFeaturePromise => ({
              type: "travel",
              point: { type: "joint", bone: "hips" },
              from: `bottom${i}`,
              to: `top${i}`,
              measure: "height",
              minimum: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
            }),
          ),
          { type: "end", base: "standing" },
        ],
      }),
    ),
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
        location: { file: "packages/motions/src/executable/cases/feature/exerciseFeatures.ts", line: 92, column: 9 },
        performers: [PERFORMER],
        get composition() {
          const { kind, bpm, count } = params;
          let score: AutoMovieMotionHumanWorkout.IDance;
          if (params.kind === "bounce" || params.kind === "sway") {
            const input = stage[params.kind];
            if (!input) throw new MissingMotionFeatureInput(`Missing ${kind} beat cues and lead.`);
            score = { ...input, kind: params.kind, bpm, excursion: params.excursion };
          } else if (kind === "boxStep" || kind === "stepTouch") {
            const input = stage[kind];
            if (!input) throw new MissingMotionFeatureInput(`Missing ${kind} beats, lead, lift and foot placements.`);
            score = { ...input, kind, bpm };
          } else throw new Error(`No retained pivot declaration for ${kind}.`);
          if (score.beats.length !== count)
            throw new MissingMotionFeatureInput(`${kind} requires exactly ${count} authored beats.`);
          return AutoMovieMotionHumanChain.subject("a").play({
            id: "dance",
            location: { file: "packages/motions/src/executable/cases/feature/exerciseFeatures.ts", line: 110, column: 13 },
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
      location: { file: "packages/motions/src/executable/cases/feature/exerciseFeatures.ts", line: 128, column: 7 },
      performers: [PERFORMER],
      get composition() {
        if (stage.mountainHold === undefined)
          throw new MissingMotionFeatureInput("Mountain pose requires an authored hold in seconds.");
        return AutoMovieMotionHumanChain.subject("a").play({
          id: "mountainPose",
          location: { file: "packages/motions/src/executable/cases/feature/exerciseFeatures.ts", line: 135, column: 11 },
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

/**
 * What each standing exercise does that no other does. The lowering exercises
 * bring the hips down and press them back up; the high knee brings the right
 * thigh level, the first knee when `side` is absent; the butt kick folds the
 * right knee to 130 degrees (Novacheck 1998).
 */
function observe(
  kind: (typeof KINDS)[number],
): IMotionFeaturePromise[] {
  switch (kind) {
    case "squat":
    case "lunge":
    case "lungeTwist":
    case "splitSquat":
      return [1, 2, 3].map(
        (i): IMotionFeaturePromise => ({
          type: "travel",
          point: { type: "joint", bone: "hips" },
          from: `bottom${i}`,
          to: `top${i}`,
          measure: "height",
          minimum: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
        }),
      );
    case "highKnees":
      return [
        {
          type: "bend",
          bone: "rightUpperLeg",
          axis: "flexion",
          during: { type: "at", instants: ["bottom1"] },
          minimum: 90 - AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT_ANGLE,
        },
        {
          type: "bend",
          bone: "leftUpperLeg",
          axis: "flexion",
          during: { type: "at", instants: ["bottom2"] },
          minimum: 90 - AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT_ANGLE,
        },
      ];
    case "buttKicks":
      return [
        {
          type: "bend",
          bone: "rightLowerLeg",
          axis: "flexion",
          during: { type: "at", instants: ["bottom1"] },
          minimum: 130 - AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT_ANGLE,
          maximum: 130 + AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT_ANGLE,
        },
      ];
    case "jumpingJack":
      return [];
  }
}

/** The one person, standing at the origin. */
const PERFORMER: IMotionFeatureCase.IPerformer = {
  subject: "a",
  body: "m-average",
};

/** The workout rows that lower the hips and press them back up. */
const LOWERING: readonly AutoMovieMotionHumanWorkout.Standing[] = [
  "backSquat",
  "frontSquat",
  "gobletSquat",
  "deadlift",
  "romanianDeadlift",
];

/** The workout rows an unloaded standing entry performs. */
const ROWS = [
  "arabesque",
  "armCircles",
  "backSquat",
  "bentOverRow",
  "calfRaise",
  "chestStretch",
  "closedHold",
  "curl",
  "deadlift",
  "frontRaise",
  "frontSquat",
  "gobletSquat",
  "goodMorning",
  "kettlebellSwing",
  "lateralRaise",
  "legSwings",
  "lowBlock",
  "overheadPress",
  "powerClean",
  "risingBlock",
  "romanianDeadlift",
  "shrug",
  "snatch",
  "streetRock",
  "tricepsExtension",
  "tricepsStretch",
] as const satisfies readonly AutoMovieMotionHumanWorkout.Standing[];

/** The standing exercises. */
const KINDS = [
  "squat",
  "lunge",
  "lungeTwist",
  "splitSquat",
  "highKnees",
  "buttKicks",
  "jumpingJack",
] as const satisfies readonly IAutoMovieMotionHumanExercise.Kind[];
