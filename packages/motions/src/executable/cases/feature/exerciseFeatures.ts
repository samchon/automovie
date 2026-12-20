import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type { IAutoMovieMotionHumanExercise } from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanWorkout } from "../../../templates/activity/exercise/AutoMovieMotionHumanWorkout";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * A standing exercise reaches the bottom of each of its three repetitions in
 * turn and ends standing.
 */
export function exerciseFeatures(): readonly IMotionFeatureCase[] {
  return [
    ...KINDS.map(
      (kind): IMotionFeatureCase => ({
        name: `exercise-${kind}`,
        performers: [PERFORMER],
        composition: AutoMovieMotionHumanChain.subject("a").play({
          name: "exercise",
          template: AutoMovieMotionHumanWorkout.exercise,
          params: { kind, count: 3 },
        }).node,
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
        performers: [PERFORMER],
        composition: AutoMovieMotionHumanChain.subject("a").play({
          name: "workout",
          template: AutoMovieMotionHumanWorkout.workout,
          params: { kind, count: 2 },
        }).node,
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
        performers: [PERFORMER],
        composition: AutoMovieMotionHumanChain.subject("a").play({
          name: "dance",
          template: AutoMovieMotionHumanWorkout.dance,
          params,
        }).node,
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
      performers: [PERFORMER],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        name: "mountainPose",
        template: AutoMovieMotionHumanWorkout.mountainPose,
        params: {},
      }).node,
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
