import { AutoMovieArchetypeSeat } from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryQuaternion, AutoMovieGeometryRigidTransform, AutoMovieGeometryTransform } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanSide,
  IAutoMovieMotionPerformance,
} from "@automovie/interface";

import { here } from "../../../internal/test/here";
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
  sets?: Readonly<Record<string, Omit<AutoMovieMotionHumanMat.ISet, "count">>>;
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
        location: here(),
        performers: [PERFORMER],
        get props() {
          if (variant === "incline") return [bench(stage.bench, INCLINE_EDGE, 180)];
          if (variant === "decline") return [bench(stage.bench, DECLINE_EDGE, 0)];
          return [];
        },
        get composition() {
          return AutoMovieMotionHumanChain.subject("a").play({
            id: "pushUp",
            location: here(),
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
          ...(["leftLowerArm", "rightLowerArm"] as const).flatMap((bone): IMotionFeaturePromise[] => [
            { type: "bend", bone, axis: "flexion", during: when("bottom1", "bottom2"), minimum: DEFAULT_PUSH.elbow - 15 },
            { type: "bend", bone, axis: "flexion", during: when("top1", "top2"), maximum: 15 },
          ]),
          palmsApart(variant === "wide" ? { minimum: 0.6 } : { maximum: 0.55 }),
          { type: "end", base: "standing" },
        ],
      };
    }),
    ...(["left", "right"] as const satisfies readonly AutoMovieHumanSide[]).map(
      (side): IMotionFeatureCase => ({
        name: `mat-side-plank-${side}`,
        location: here(),
        performers: [PERFORMER],
        get composition() {
          return AutoMovieMotionHumanChain.subject("a").play({
            id: "sidePlank",
            location: here(),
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
          // The free shoulder stands over the bearing one, and the body is one line to the heels.
          {
            type: "past", as: "share", point: { type: "joint", bone: `${side === "left" ? "right" : "left"}UpperArm` },
            of: { type: "joint", bone: `${side}UpperArm` }, along: UP, during: when("sided", "held"), minimum: 0.8,
          },
          ...line("sided", "held"),
          { type: "end", base: "standing" },
        ],
      }),
    ),
    {
      name: "mat-sun-salutation",
      location: here(),
      performers: [PERFORMER],
      get composition() {
        return AutoMovieMotionHumanChain.subject("a").play({
          id: "sunSalutation",
          location: here(),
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
        // The hands high; the chest up over straight arms; then the hips the highest of all.
        ...(["leftHand", "rightHand"] as const).map((bone): IMotionFeaturePromise => ({
          type: "past", point: { type: "joint", bone }, of: { type: "joint", bone: "head" }, along: UP, during: when("raised", "reached"), minimum: 0.1,
        })),
        { type: "past", point: { type: "joint", bone: "neck" }, of: HIPS, along: UP, during: when("upward"), minimum: 0.2 },
        { type: "past", point: HIPS, of: { type: "joint", bone: "neck" }, along: UP, during: when("downward"), minimum: 0.2 },
        { type: "past", point: HIPS, of: { type: "joint", bone: "neck" }, along: UP, during: when("folded"), minimum: 0.1 },
        { type: "end", base: "standing" },
      ],
    },
    {
      name: "mat-plank",
      location: here(),
      performers: [PERFORMER],
      get composition() {
        return AutoMovieMotionHumanChain.subject("a").play({
          id: "plank",
          location: here(),
          ...AutoMovieMotionHumanMat.plank({ ...(stage.plank ?? DEFAULT_FRONT), hold: 2 }),
        });
      },
      promises: [
        { type: "order", instants: [...DOWN, "held"] },
        { type: "last", from: "plank", to: "held", minimum: 2 },
        ...line("plank", "held"),
        { type: "end", base: "standing" },
      ],
    },
    ...SETS.map(
      ([name, template, events, moves, shown]): IMotionFeatureCase => ({
        name: `mat-${name}`,
        location: here(),
        performers: [PERFORMER],
        get composition() {
          return AutoMovieMotionHumanChain.subject("a").play({
            id: name,
            location: here(),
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
              ([bone, from, to, measure, metres]): IMotionFeaturePromise => ({
                type: "travel",
                point: { type: "joint", bone },
                from: `${from}${i}`,
                to: `${to}${i}`,
                measure,
                ...(measure === "height" ? { maximum: -metres } : { minimum: metres }),
              }),
            ),
          ),
          ...(shown === undefined ? [] : [1, 2].flatMap(shown)),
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

const UP = { x: 0, y: 1, z: 0 } as const;
const AHEAD = { x: 0, y: 0, z: 1 } as const;
const HIPS = { type: "joint", bone: "hips" } as const;

function when(...instants: readonly string[]): IMotionFeatureCase.IAt {
  return { type: "at", instants };
}

/** The palms stand this far apart in every repetition. */
function palmsApart(range: { readonly minimum?: number; readonly maximum?: number }): IMotionFeaturePromise {
  return {
    type: "apart", a: { type: "region", region: "palmLeft" }, b: { type: "region", region: "palmRight" },
    during: when("bottom1", "top1", "bottom2", "top2"), ...range,
  };
}

/** Straight knees, and hips on the way from the neck to the feet. */
function line(from: string, to: string): readonly IMotionFeaturePromise[] {
  return [
    ...(["leftLowerLeg", "rightLowerLeg"] as const).map((bone): IMotionFeaturePromise => ({
      type: "bend", bone, axis: "flexion", during: { type: "between", from, to }, maximum: 15,
    })),
    { type: "past", as: "share", point: { type: "joint", bone: "neck" }, of: HIPS, along: AHEAD, during: when(from, to), minimum: 0.85 },
    { type: "past", as: "share", point: HIPS, of: { type: "joint", bone: "leftFoot" }, along: AHEAD, during: when(from, to), minimum: 0.85 },
  ];
}

/** The shoulder of the other side comes before that of the side the trunk is turned to. */
function turnedTo(event: string, side: AutoMovieHumanSide): IMotionFeaturePromise {
  const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
  return {
    type: "past", point: { type: "joint", bone: `${other}UpperArm` }, of: { type: "joint", bone: `${side}UpperArm` },
    along: AHEAD, during: when(event), minimum: 0.1,
  };
}

/** The same turn of a trunk that lies on its back: the other shoulder is the higher one. */
function turnedOver(event: string, side: AutoMovieHumanSide): IMotionFeaturePromise {
  const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
  return {
    type: "past", point: { type: "joint", bone: `${other}UpperArm` }, of: { type: "joint", bone: `${side}UpperArm` },
    along: UP, during: when(event), minimum: 0.1,
  };
}

/** The repetition sets, the events of each repetition in order, what moves by at least how many metres, and what a repetition shows. */
const SETS: readonly (readonly [
  string,
  typeof AutoMovieMotionHumanMat.crunch,
  readonly string[],
  readonly (readonly [
    AutoMovieHumanoidBone,
    string,
    string,
    "distance" | "floor" | "height",
    number,
  ])[],
  ((round: number) => readonly IMotionFeaturePromise[])?,
])[] = [
  [
    "mountainClimber",
    AutoMovieMotionHumanMat.mountainClimber,
    ["left", "leftBack", "right", "rightBack"],
    // The knee is drawn toward the chest and back.
    [
      ["leftLowerLeg", "leftBack", "left", "distance", 0.2],
      ["rightLowerLeg", "rightBack", "right", "distance", 0.2],
    ],
  ],
  // The shoulders curl off the floor, then lie back.
  [
    "crunch",
    AutoMovieMotionHumanMat.crunch,
    ["curl", "lower"],
    [["upperChest", "curl", "lower", "height", 0.05]],
    // The pelvis stays where it lies.
    (round) => [{ type: "travel", point: HIPS, from: `curl${round}`, to: `lower${round}`, maximum: 0.03 }],
  ],
  // The trunk comes up toward the knees, then lies back.
  [
    "sitUp",
    AutoMovieMotionHumanMat.sitUp,
    ["up", "down"],
    [["upperChest", "up", "down", "height", 0.25]],
    (round) => [{ type: "past", as: "share", point: { type: "joint", bone: "neck" }, of: HIPS, along: UP, during: when(`up${round}`), minimum: 0.85 }],
  ],
  // The trunk turns to the knee that is drawn in while the other leg goes out, both feet and the shoulders in the air.
  [
    "bicycleCrunch",
    AutoMovieMotionHumanMat.bicycleCrunch,
    ["left", "right"],
    [],
    (round) => (["left", "right"] as const).flatMap((side): readonly IMotionFeaturePromise[] => [
      turnedOver(`${side}${round}`, side),
      {
        type: "past", point: { type: "joint", bone: `${side === "left" ? "right" : "left"}LowerLeg` }, of: { type: "joint", bone: `${side}LowerLeg` },
        along: AHEAD, during: when(`${side}${round}`), minimum: 0.1,
      },
      ...(["leftFoot", "rightFoot", "upperChest"] as const).map((bone): IMotionFeaturePromise => ({
        type: "past", point: { type: "joint", bone }, of: { type: "world", point: { x: 0, y: 0, z: 0 } }, along: UP, during: when(`${side}${round}`), minimum: 0.12,
      })),
    ]),
  ],
  // The legs rise square to the floor, then lower.
  [
    "lyingLegRaise",
    AutoMovieMotionHumanMat.lyingLegRaise,
    ["raise", "lower"],
    [["leftFoot", "raise", "lower", "height", 0.5], ["rightFoot", "raise", "lower", "height", 0.5]],
    (round) => (["leftUpperLeg", "rightUpperLeg"] as const).map((bone): IMotionFeaturePromise => ({
      type: "bend", bone, axis: "flexion", during: when(`raise${round}`), minimum: 80, maximum: 100,
    })),
  ],
  // The hips lift in line with the thighs, then lower.
  [
    "gluteBridge",
    AutoMovieMotionHumanMat.gluteBridge,
    ["bridge", "lower"],
    [["hips", "bridge", "lower", "height", 0.1]],
    (round) => (["leftUpperLeg", "rightUpperLeg"] as const).map((bone): IMotionFeaturePromise => ({
      type: "bend", bone, axis: "flexion", during: when(`bridge${round}`), maximum: 15,
    })),
  ],
  // The trunk turns to each side over still hips.
  [
    "russianTwist",
    AutoMovieMotionHumanMat.russianTwist,
    ["left", "right"],
    [],
    (round) => [
      turnedTo(`left${round}`, "left"), turnedTo(`right${round}`, "right"),
      { type: "travel", point: HIPS, from: `left${round}`, to: `right${round}`, maximum: 0.03 },
    ],
  ],
  // One hand reaches ahead as the opposite foot reaches back, then they return.
  [
    "birdDog",
    AutoMovieMotionHumanMat.birdDog,
    ["reachRight", "returnRight", "reachLeft", "returnLeft"],
    [
      ["rightHand", "returnRight", "reachRight", "floor", 0.25],
      ["leftHand", "returnLeft", "reachLeft", "floor", 0.25],
      ["leftFoot", "returnRight", "reachRight", "floor", 0.2],
      ["rightFoot", "returnLeft", "reachLeft", "floor", 0.2],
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
const BENCH = { kind: "prop", subject: SUBJECT, point: "seat" } as const;

/** Metres ahead of the performer to the incline bench's front edge. */
const INCLINE_EDGE: number = 0.9;

/** Metres to the decline bench's front edge, behind the performer. */
const DECLINE_EDGE: number = -1;

const DEFAULT_BENCH: NonNullable<IMatStage["bench"]> = {
  location: here(),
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

const DEFAULT_SETS: NonNullable<IMatStage["sets"]> = Object.fromEntries(SETS.map(([name]) => [name, SET_TIMING]));
