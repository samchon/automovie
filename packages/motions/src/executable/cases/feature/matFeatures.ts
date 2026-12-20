import { AutoMovieArchetypeSeat } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionPerformance,
  IAutoMovieMotionTarget,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanMat } from "../../../templates/activity/exercise/AutoMovieMotionHumanMat";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * The mat exercises: the body goes down from standing into the front support,
 * each repetition reaches its bottom and its top in turn, and the body ends
 * standing.
 */
export function matFeatures(): readonly IMotionFeatureCase[] {
  return [
    ...VARIANTS.map((variant): IMotionFeatureCase => {
      const props: IAutoMovieMotionPerformance.IProp[] =
        variant === "incline"
          ? [bench(INCLINE_EDGE, 180)]
          : variant === "decline"
            ? [bench(DECLINE_EDGE, 0)]
            : [];
      return {
        name: `mat-push-up-${variant}`,
        location: { file: "packages/motions/src/executable/cases/feature/matFeatures.ts", line: 33, column: 9 },
        performers: [PERFORMER],
        ...(props.length === 0 ? {} : { props }),
        composition: AutoMovieMotionHumanChain.subject("a").play({
          id: "pushUp",
          location: { file: "packages/motions/src/executable/cases/feature/matFeatures.ts", line: 38, column: 11 },
          ...AutoMovieMotionHumanMat.pushUp({
            count: 2,
            variant,
            ...(props.length === 0 ? {} : { on: BENCH }),
          }),
        }),
        promises: [
          {
            type: "order",
            instants: [
              ...DOWN,
              "bottom1",
              "top1",
              "bottom2",
              "top2",
            ],
          },
          { type: "end", base: "standing" },
        ],
      };
    }),
    ...(["left", "right"] as const satisfies readonly AutoMovieHumanSide[]).map(
      (side): IMotionFeatureCase => ({
        name: `mat-side-plank-${side}`,
        location: { file: "packages/motions/src/executable/cases/feature/matFeatures.ts", line: 63, column: 9 },
        performers: [PERFORMER],
        composition: AutoMovieMotionHumanChain.subject("a").play({
          id: "sidePlank",
          location: { file: "packages/motions/src/executable/cases/feature/matFeatures.ts", line: 67, column: 11 },
          ...AutoMovieMotionHumanMat.sidePlank({ hold: 2, side }),
        }),
        promises: [
          { type: "order", instants: [...DOWN, "sided", "held"] },
          { type: "last", from: "sided", to: "held", minimum: 2 },
          {
            type: "contact",
            part: side === "left" ? "leftHand" : "rightHand",
            kind: "bear",
            open: true,
            during: { type: "between", from: "sided", to: "held" },
          },
          {
            type: "contact",
            part: side === "left" ? "rightHand" : "leftHand",
            kind: "bear",
            open: false,
            during: { type: "between", from: "sided", to: "held" },
          },
          { type: "end", base: "standing" },
        ],
      }),
    ),
    {
      name: "mat-sun-salutation",
      location: { file: "packages/motions/src/executable/cases/feature/matFeatures.ts", line: 93, column: 7 },
      performers: [PERFORMER],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "sunSalutation",
        location: { file: "packages/motions/src/executable/cases/feature/matFeatures.ts", line: 97, column: 9 },
        ...AutoMovieMotionHumanMat.sunSalutation({ hold: 1 }),
      }),
      promises: [
        {
          type: "order",
          instants: [
            "raised",
            ...DOWN,
            "lowered",
            "upward",
            "downward",
            "folded",
            "reached",
          ],
        },
        { type: "end", base: "standing" },
      ],
    },
    {
      name: "mat-plank",
      location: { file: "packages/motions/src/executable/cases/feature/matFeatures.ts", line: 118, column: 7 },
      performers: [PERFORMER],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "plank",
        location: { file: "packages/motions/src/executable/cases/feature/matFeatures.ts", line: 122, column: 9 },
        ...AutoMovieMotionHumanMat.plank({ hold: 2 }),
      }),
      promises: [
        { type: "order", instants: [...DOWN, "held"] },
        { type: "last", from: "plank", to: "held", minimum: 2 },
        { type: "end", base: "standing" },
      ],
    },
    ...SETS.map(
      ([name, template, events, moves]): IMotionFeatureCase => ({
        name: `mat-${name}`,
        location: { file: "packages/motions/src/executable/cases/feature/matFeatures.ts", line: 134, column: 9 },
        performers: [PERFORMER],
        composition: AutoMovieMotionHumanChain.subject("a").play({
          id: name,
          location: { file: "packages/motions/src/executable/cases/feature/matFeatures.ts", line: 138, column: 11 },
          ...template({ count: 2 }),
        }),
        promises: [
          {
            type: "order",
            instants: [1, 2].flatMap((i): string[] =>
              events.map((event): string => `${event}${i}`),
            ),
          },
          // What the exercise moves, in each of its two repetitions.
          ...[1, 2].flatMap((i): IMotionFeaturePromise[] =>
            moves.map(
              ([bone, from, to, measure]): IMotionFeaturePromise => ({
                type: "travel",
                point: { type: "joint", bone },
                from: `${from}${i}`,
                to: `${to}${i}`,
                measure,
                ...(measure === "height"
                  ? { maximum: -AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT }
                  : { minimum: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT }),
              }),
            ),
          ),
          { type: "end", base: "standing" },
        ],
      }),
    ),
  ];
}

/** The repetition sets and the events of each repetition, in order. */
const SETS: readonly (readonly [
  string,
  typeof AutoMovieMotionHumanMat.crunch,
  readonly string[],
  readonly (readonly [
    AutoMovieHumanoidBone,
    string,
    string,
    "distance" | "floor" | "height",
  ])[],
])[] = [
  [
    "mountainClimber",
    AutoMovieMotionHumanMat.mountainClimber,
    ["left", "leftBack", "right", "rightBack"],
    // The knee is drawn toward the chest and back.
    [
      ["leftLowerLeg", "leftBack", "left", "distance"],
      ["rightLowerLeg", "rightBack", "right", "distance"],
    ],
  ],
  // The shoulders curl off the floor, then lie back.
  [
    "crunch",
    AutoMovieMotionHumanMat.crunch,
    ["curl", "lower"],
    [["upperChest", "curl", "lower", "height"]],
  ],
  // The trunk comes up toward the knees, then lies back.
  [
    "sitUp",
    AutoMovieMotionHumanMat.sitUp,
    ["up", "down"],
    [["upperChest", "up", "down", "height"]],
  ],
  ["bicycleCrunch", AutoMovieMotionHumanMat.bicycleCrunch, ["left", "right"], []],
  // The legs rise square to the floor, then lower.
  [
    "lyingLegRaise",
    AutoMovieMotionHumanMat.lyingLegRaise,
    ["raise", "lower"],
    [["leftFoot", "raise", "lower", "height"]],
  ],
  // The hips lift in line with the thighs, then lower.
  [
    "gluteBridge",
    AutoMovieMotionHumanMat.gluteBridge,
    ["bridge", "lower"],
    [["hips", "bridge", "lower", "height"]],
  ],
  ["russianTwist", AutoMovieMotionHumanMat.russianTwist, ["left", "right"], []],
  // One hand reaches ahead as the opposite foot reaches back, then they return.
  [
    "birdDog",
    AutoMovieMotionHumanMat.birdDog,
    ["reachRight", "returnRight", "reachLeft", "returnLeft"],
    [
      ["rightHand", "returnRight", "reachRight", "floor"],
      ["leftHand", "returnLeft", "reachLeft", "floor"],
    ],
  ],
];

/**
 * A backless bench with its seat's front edge `edge` metres along the
 * performer's facing, the edge toward the performer; `yaw` 180 turns the front
 * toward a performer behind the bench.
 */
function bench(edge: number, yaw: number): IAutoMovieMotionPerformance.IProp {
  const model = AutoMovieArchetypeSeat.create({ location: { file: "packages/motions/src/executable/cases/feature/matFeatures.ts", line: 240, column: 49 }, kind: "backlessBench" });
  const seat: IAutoMovieAffordance | undefined = model.affordances.find(
    (affordance: IAutoMovieAffordance): boolean => affordance.id === "seat",
  );
  if (seat === undefined) throw new Error("A backless bench declares its seat");
  // The seat's front edge lies `forward` ahead of the bench's origin in its own
  // frame; turned by `yaw`, it lies that far toward the performer.
  const forward: number = seat.frame.translation.z;
  return AutoMovieMotionHumanObject.prop({
    id: SUBJECT,
    location: { file: "packages/motions/src/executable/cases/feature/matFeatures.ts", line: 250, column: 5 },
    subject: model,
    frame: { position: { x: 0, y: 0, z: yaw === 0 ? edge - forward : edge + forward }, rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(yaw) },
  });
}

/** The push-up variants. */
const VARIANTS = [
  "standard",
  "wide",
  "pike",
  "incline",
  "decline",
] as const satisfies readonly AutoMovieMotionHumanMat.PushUpVariant[];

/**
 * The events of the way down from standing into the front support: the palms
 * laid down, one foot stepped back and the other set beside it.
 */
const DOWN: readonly string[] = ["palms", "stepBack", "plank"];

/** The one person, standing at the origin. */
const PERFORMER: IMotionFeatureCase.IPerformer = {
  subject: "a",
  body: "m-average",
};

/** The bench prop's subject id. */
const SUBJECT: string = "bench";

/** The bench's seat, the raised surface an incline or decline set bears on. */
const BENCH: IAutoMovieMotionTarget = {
  kind: "prop",
  subject: SUBJECT,
  point: "seat",
};

/** Metres ahead of the performer to the incline bench's front edge. */
const INCLINE_EDGE: number = 0.9;

/** Metres to the decline bench's front edge, behind the performer. */
const DECLINE_EDGE: number = -1;
