import { AutoMovieArchetypeSeat } from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion, AutoMovieGeometryRigidTransform, AutoMovieGeometryTransform } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanSide,
  IAutoMovieMotionPerformance,
  IAutoMovieMotionTarget,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanMat } from "../../../templates/activity/exercise/AutoMovieMotionHumanMat";
import { requireValue } from "../requireValue";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

type Rise = { exit: AutoMovieMotionHumanMat.IExit };
type Push = Omit<AutoMovieMotionHumanMat.IPush, "count"> & Rise;
interface IMatStage {
  bench?: Omit<AutoMovieArchetypeSeat.ISharedSeatParams, "kind"> & Pick<AutoMovieArchetypeSeat.IParams, "location"> & { seed?: number };
  push?: Partial<Record<AutoMovieMotionHumanMat.PushUpVariant, Push & { spread?: number }>>;
  plank?: AutoMovieMotionHumanMat.IFront & Rise;
  side?: Partial<Record<AutoMovieHumanSide, Omit<AutoMovieMotionHumanMat.ISidePlank, "hold" | "side"> & Rise>>;
  sun?: Omit<Required<AutoMovieMotionHumanMat.ISunSalutation>, "hold">;
  sets?: Readonly<Record<string, Omit<Required<AutoMovieMotionHumanMat.ISet>, "count">>>;
}

/**
 * The mat exercises: the body goes down from standing into the front support,
 * each repetition reaches its bottom and its top in turn, and the body ends
 * standing.
 */
export function matFeatures(stage: IMatStage = {}): readonly IMotionFeatureCase[] {
  return [
    ...VARIANTS.map((variant): IMotionFeatureCase => {
      return {
        name: `mat-push-up-${variant}`,
        location: { file: "packages/motions/src/executable/cases/feature/matFeatures.ts", line: 39, column: 9 },
        performers: [PERFORMER],
        get props() {
          if (variant === "incline") return [bench(stage.bench, INCLINE_EDGE, 180)];
          if (variant === "decline") return [bench(stage.bench, DECLINE_EDGE, 0)];
          return [];
        },
        get composition() {
          return AutoMovieMotionHumanChain.subject("a").play({
            id: "pushUp",
            location: { file: "packages/motions/src/executable/cases/feature/matFeatures.ts", line: 49, column: 13 },
            ...pushUp(variant, stage),
          });
        },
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
        location: { file: "packages/motions/src/executable/cases/feature/matFeatures.ts", line: 71, column: 9 },
        performers: [PERFORMER],
        get composition() {
          return AutoMovieMotionHumanChain.subject("a").play({
            id: "sidePlank",
            location: { file: "packages/motions/src/executable/cases/feature/matFeatures.ts", line: 76, column: 13 },
            ...AutoMovieMotionHumanMat.sidePlank({ ...(stage.side?.[side] ?? DEFAULT_SIDE_PLANK), hold: 2, side }),
          });
        },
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
      location: { file: "packages/motions/src/executable/cases/feature/matFeatures.ts", line: 103, column: 7 },
      performers: [PERFORMER],
      get composition() {
        return AutoMovieMotionHumanChain.subject("a").play({
          id: "sunSalutation",
          location: { file: "packages/motions/src/executable/cases/feature/matFeatures.ts", line: 108, column: 11 },
          ...AutoMovieMotionHumanMat.sunSalutation({ ...(stage.sun ?? DEFAULT_SUN), hold: 1 }),
        });
      },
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
      location: { file: "packages/motions/src/executable/cases/feature/matFeatures.ts", line: 130, column: 7 },
      performers: [PERFORMER],
      get composition() {
        return AutoMovieMotionHumanChain.subject("a").play({
          id: "plank",
          location: { file: "packages/motions/src/executable/cases/feature/matFeatures.ts", line: 135, column: 11 },
          ...AutoMovieMotionHumanMat.plank({ ...(stage.plank ?? DEFAULT_FRONT), hold: 2 }),
        });
      },
      promises: [
        { type: "order", instants: [...DOWN, "held"] },
        { type: "last", from: "plank", to: "held", minimum: 2 },
        { type: "end", base: "standing" },
      ],
    },
    ...SETS.map(
      ([name, template, events, moves]): IMotionFeatureCase => ({
        name: `mat-${name}`,
        location: { file: "packages/motions/src/executable/cases/feature/matFeatures.ts", line: 148, column: 9 },
        performers: [PERFORMER],
        get composition() {
          return AutoMovieMotionHumanChain.subject("a").play({
            id: name,
            location: { file: "packages/motions/src/executable/cases/feature/matFeatures.ts", line: 153, column: 13 },
            ...template({ ...(stage.sets?.[name] ?? DEFAULT_SETS[name]), count: 2 }),
          });
        },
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

function pushUp(variant: AutoMovieMotionHumanMat.PushUpVariant, stage: IMatStage) {
  const input = stage.push?.[variant] ?? DEFAULT_PUSH;
  const motion = { ...input, count: 2 };
  if (variant === "wide")
    return AutoMovieMotionHumanMat.pushUp({ ...motion, variant, spread: input.spread ?? 25 });
  if (variant === "incline" || variant === "decline")
    return AutoMovieMotionHumanMat.pushUp({ ...motion, variant, on: BENCH });
  return AutoMovieMotionHumanMat.pushUp({ ...motion, variant });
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
function bench(input: IMatStage["bench"], edge: number, yaw: number): IAutoMovieMotionPerformance.IProp {
  const { seed, ...settings } = input ?? DEFAULT_BENCH;
  const model = AutoMovieArchetypeSeat.create({ ...settings, kind: "backlessBench" }, seed);
  const compiler = new AutoMovieCompiler();
  try {
    const reader = requireValue(compiler.model.prepare(model, { tables: ["site"], sites: ["seat"] }));
    const seat = requireValue(reader.read({
      type: "site", id: "seat", state: {}, placement: AutoMovieGeometryTransform.identity(),
    }));
    const frame = AutoMovieGeometryRigidTransform.prepareParent({
      position: { x: 0, y: 0, z: seat.frame.translation.z }, rotation: AutoMovieGeometryQuaternion.identity(),
    })({
      position: { x: 0, y: 0, z: edge },
      rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(yaw),
    });
    return AutoMovieMotionHumanObject.prop({
      id: SUBJECT,
      location: settings.location,
      subject: model, frame,
      fixed: true,
    });
  } finally {
    compiler.close();
  }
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

const DEFAULT_BENCH: NonNullable<IMatStage["bench"]> = {
  location: { file: "packages/motions/src/executable/cases/feature/matFeatures.ts", line: 325, column: 3 },
  seatHeight: 0.45,
  seatDepth: 0.55,
  mass: 20,
  places: 2,
  seed: 1,
};

const DEFAULT_EXIT: AutoMovieMotionHumanMat.IExit = {
  stepIn: 0.4,
  crouch: 0.4,
  stand: 0.5,
};

const DEFAULT_FRONT: AutoMovieMotionHumanMat.IFront & Rise = {
  lead: "right",
  palms: 0.6,
  stepBack: 0.4,
  plank: 0.4,
  footLift: 0.08,
  exit: DEFAULT_EXIT,
};

const DEFAULT_PUSH: Push & { spread?: number } = {
  ...DEFAULT_FRONT,
  lower: 0.6,
  press: 0.6,
  elbow: 90,
  spread: 25,
};

const DEFAULT_SIDE_PLANK: Omit<AutoMovieMotionHumanMat.ISidePlank, "hold" | "side"> & Rise = {
  ...DEFAULT_FRONT,
  turn: 0.5,
  return: 0.5,
};

const DEFAULT_SUN: NonNullable<IMatStage["sun"]> = {
  lead: "right",
  raise: 0.5,
  fold: 0.6,
  stepBack: 0.4,
  plank: 0.4,
  footLift: 0.08,
  lower: 0.5,
  upward: 0.5,
  downward: 0.5,
  elbow: 90,
  exit: { stepIn: 0.4, fold: 0.4, reach: 0.4, stand: 0.4 },
};

const SET_TIMING = { enter: 0.8, out: 0.5, back: 0.5, reset: 0.25, hold: 0.25, recover: 0.8 } as const;
const SUPINE_REST = { pitch: -90, joints: { leftUpperLeg: { flexion: 60 }, rightUpperLeg: { flexion: 60 }, leftLowerLeg: { flexion: 90 }, rightLowerLeg: { flexion: 90 } } } as const;

const DEFAULT_SETS: NonNullable<IMatStage["sets"]> = {
  mountainClimber: {
    ...SET_TIMING,
    rest: { joints: { leftLowerArm: { flexion: 0 }, rightLowerArm: { flexion: 0 }, leftLowerLeg: { flexion: 0 }, rightLowerLeg: { flexion: 0 } } },
    effort: { joints: { leftLowerArm: { flexion: 0 }, rightLowerArm: { flexion: 0 }, leftUpperLeg: { flexion: 95 }, leftLowerLeg: { flexion: 95 }, rightLowerLeg: { flexion: 0 } } },
  },
  crunch: {
    ...SET_TIMING,
    rest: SUPINE_REST,
    effort: { ...SUPINE_REST, pitch: -55, joints: { ...SUPINE_REST.joints, spine: { flexion: 30 }, chest: { flexion: 20 } } },
  },
  sitUp: {
    ...SET_TIMING,
    rest: SUPINE_REST,
    effort: { ...SUPINE_REST, pitch: 0, joints: { ...SUPINE_REST.joints, leftUpperLeg: { flexion: 85 }, rightUpperLeg: { flexion: 85 } } },
  },
  bicycleCrunch: {
    ...SET_TIMING,
    rest: { pitch: -45, joints: { leftUpperLeg: { flexion: 70 }, rightUpperLeg: { flexion: 70 }, leftLowerLeg: { flexion: 70 }, rightLowerLeg: { flexion: 70 } } },
    effort: { pitch: -45, yaw: 25, joints: { leftUpperLeg: { flexion: 95 }, leftLowerLeg: { flexion: 95 }, rightUpperLeg: { flexion: 25 }, rightLowerLeg: { flexion: 15 } } },
  },
  lyingLegRaise: {
    ...SET_TIMING,
    rest: { pitch: -90, joints: { leftUpperLeg: { flexion: 0 }, rightUpperLeg: { flexion: 0 }, leftLowerLeg: { flexion: 0 }, rightLowerLeg: { flexion: 0 } } },
    effort: { pitch: -90, joints: { leftUpperLeg: { flexion: 90 }, rightUpperLeg: { flexion: 90 }, leftLowerLeg: { flexion: 0 }, rightLowerLeg: { flexion: 0 } } },
  },
  gluteBridge: {
    ...SET_TIMING,
    rest: SUPINE_REST,
    effort: { pitch: -65, joints: { leftUpperLeg: { flexion: 0 }, rightUpperLeg: { flexion: 0 }, leftLowerLeg: { flexion: 90 }, rightLowerLeg: { flexion: 90 } } },
  },
  russianTwist: {
    ...SET_TIMING,
    rest: { pitch: -35, joints: { leftUpperLeg: { flexion: 80 }, rightUpperLeg: { flexion: 80 }, leftLowerLeg: { flexion: 80 }, rightLowerLeg: { flexion: 80 } } },
    effort: { pitch: -35, yaw: 35, joints: { leftUpperLeg: { flexion: 80 }, rightUpperLeg: { flexion: 80 }, leftLowerLeg: { flexion: 80 }, rightLowerLeg: { flexion: 80 } } },
  },
  birdDog: {
    ...SET_TIMING,
    rest: { pitch: 90, joints: { leftUpperArm: { flexion: 90 }, rightUpperArm: { flexion: 90 }, leftUpperLeg: { flexion: 90 }, rightUpperLeg: { flexion: 90 }, leftLowerLeg: { flexion: 90 }, rightLowerLeg: { flexion: 90 } } },
    effort: { pitch: 90, joints: { leftUpperArm: { flexion: 90 }, rightUpperArm: { flexion: 170 }, rightLowerArm: { flexion: 0 }, leftUpperLeg: { flexion: 0 }, leftLowerLeg: { flexion: 0 }, rightUpperLeg: { flexion: 90 }, rightLowerLeg: { flexion: 90 } } },
  },
};
