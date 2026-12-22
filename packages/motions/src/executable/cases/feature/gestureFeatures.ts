import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanGesture,
  IAutoMovieMotionHumanGestureStroke,
  IAutoMovieMotionHumanPose,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanGesture } from "../../../primitives/human/authoring/gesture/AutoMovieMotionHumanGesture";
import { AutoMovieMotionHumanPose } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanGestureTemplates as Templates } from "../../../templates/expression/expressive/AutoMovieMotionHumanGestureTemplates";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

type Kind = IAutoMovieMotionHumanGestureStroke.Kind;
type Stroke = IAutoMovieMotionHumanGesture.IStroke;
type Stage = Partial<Record<Exclude<Kind, "point" | "palmsTogether">, Stroke>> & {
  point?: { clock: Stroke["clock"]; side: AutoMovieHumanSide };
  palmsTogether?: Omit<
    Extract<Parameters<typeof AutoMovieMotionHumanEveryday.gesture>[0], { kind: "palmsTogether" }>,
    "kind"
  >;
};

/**
 * Each gesture keeps its four phases in order. A gesture that holds the hand on
 * the face or the palms together keeps that contact through its stroke, and a
 * nod or a head shake keeps its swing inside the range of a conversational one.
 */
export function gestureFeatures(stage: Stage = {}): readonly IMotionFeatureCase[] {
  return KINDS.map((kind) => gesture(kind, stage));
}

/** One gesture played from a stand. */
function gesture(
  kind: Kind,
  stage: Stage,
): IMotionFeatureCase {
  return {
    name: `gesture-${kind}`,
    location: { file: "packages/motions/src/executable/cases/feature/gestureFeatures.ts", line: 36, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    get composition() {
      return AutoMovieMotionHumanChain.subject("a").play({
        id: "gesture",
        location: { file: "packages/motions/src/executable/cases/feature/gestureFeatures.ts", line: 41, column: 9 },
        ...AutoMovieMotionHumanEveryday.gesture(stroke(stage, kind)),
      });
    },
    promises: [
      {
        type: "order",
        instants: ["prepare", "strokeStart", "strokeEnd", "retract"],
      },
      ...own(kind),
    ],
  };
}

function stroke(stage: Stage, kind: Kind): Parameters<typeof AutoMovieMotionHumanEveryday.gesture>[0] {
  if (kind === "palmsTogether")
    return { ...(stage.palmsTogether ?? DEFAULT_PALMS_TOGETHER), kind };
  if (kind === "point") {
    const { clock, side } = stage.point ?? { clock: DEFAULT_CLOCK, side: "right" as const };
    return {
      clock,
      operations: [{
        type: "reachPoint",
        props: {
          side, times: { point: "strokeStart", relax: "end" },
          target: { type: "world", transform: { position: GOAL, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
        },
      }],
    };
  }
  return stage[kind] ?? defaultStroke(kind);
}

function poseStroke(angles: IAutoMovieMotionHumanPose.Angles): Stroke {
  return {
    clock: DEFAULT_CLOCK,
    operations: [
      AutoMovieMotionHumanPose.add({
        angles,
        start: "prepare",
        end: "end",
        rise: { start: "prepare", end: "strokeStart" },
        fall: { start: "retract", end: "end" },
      }),
    ],
  };
}

function defaultStroke(kind: Exclude<Kind, "point" | "palmsTogether">): Stroke {
  switch (kind) {
    case "touchFace":
    case "pushGlasses":
    case "scratchHead":
      return {
        clock: DEFAULT_CLOCK,
        operations: [
          AutoMovieMotionHumanReach.face({
            side: "right",
            region: TOUCHED[kind],
            contact: "touch",
            start: "strokeStart",
            end: "strokeEnd",
          }),
        ],
      };
    case "nod":
      return AutoMovieMotionHumanGesture.prepareStroke({ ...Templates.NODS.affirmative, kind });
    case "shakeHead":
      return AutoMovieMotionHumanGesture.prepareStroke({ ...Templates.HEAD_SHAKES.plain, kind, side: "left" });
    case "bow":
      return poseStroke({ spine: [20, 0, 0], chest: [15, 0, 0] });
    case "chinLift":
      return AutoMovieMotionHumanGesture.prepareStroke({ ...Templates.CHIN_LIFTS.greeting, kind });
    case "shrug":
      return poseStroke({ leftShoulder: [18, 0, 0], rightShoulder: [18, 0, 0] });
    case "squareShoulders":
      return poseStroke({ chest: [-8, 0, 0], leftShoulder: [0, 10, 0], rightShoulder: [0, 10, 0] });
    case "slump":
      return poseStroke({ spine: [12, 0, 0], chest: [10, 0, 0], head: [10, 0, 0] });
    case "cheer":
      return poseStroke({ leftUpperArm: [120, 15, 0], rightUpperArm: [120, -15, 0] });
    case "raiseHand":
      return poseStroke({ rightUpperArm: [120, -15, 0], rightLowerArm: [10, 0, 0] });
    case "palmsUp":
      return poseStroke({
        leftUpperArm: [25, 15, 0], leftLowerArm: [85, 0, 0],
        rightUpperArm: [25, -15, 0], rightLowerArm: [85, 0, 0],
      });
    case "clap":
    case "rubHands":
      return poseStroke({
        leftUpperArm: [35, -20, 0], leftLowerArm: [90, 0, 0],
        rightUpperArm: [35, 20, 0], rightLowerArm: [90, 0, 0],
      });
    case "stopPalm":
      return poseStroke({ rightUpperArm: [80, 0, 0], rightLowerArm: [10, 0, 0] });
    case "beckon":
    case "wave":
    default:
      return poseStroke({ rightUpperArm: [95, -20, 0], rightLowerArm: [85, 0, 0] });
  }
}

const DEFAULT_CLOCK: Stroke["clock"] = {
  phases: [
    { name: "prepare", length: 0.35, fixed: true },
    { name: "strokeStart", length: 0.5, fixed: true },
    { name: "strokeEnd", length: 0.25, fixed: true },
    { name: "retract", length: 0.35, fixed: true },
  ],
};

const DEFAULT_PALMS_TOGETHER: NonNullable<Stage["palmsTogether"]> = {
  site: {
    type: "proportional",
    of: { type: "site", site: "sternum" },
    axes: "heading",
    z: { metres: 0.16 },
  },
  hold: 0.6,
  approach: 0.4,
  retract: 0.4,
};

/** The promises one gesture makes besides its phases. */
function own(
  kind: IAutoMovieMotionHumanGestureStroke.Kind,
): IMotionFeaturePromise[] {
  const stroke: IMotionFeatureCase.Span = {
    type: "between",
    from: "strokeStart",
    to: "strokeEnd",
  };
  switch (kind) {
    case "touchFace":
    case "pushGlasses":
    case "scratchHead":
      return [
        {
          type: "meet",
          a: { type: "region", region: "indexTipRight" },
          b: { type: "region", region: TOUCHED[kind] },
          during: stroke,
        },
      ];
    case "palmsTogether":
      return [
        {
          type: "meet",
          a: { type: "socket", socket: "palmLeft" },
          b: { type: "socket", socket: "palmRight" },
          during: stroke,
          flat: true,
        },
      ];
    case "nod":
    case "shakeHead":
      // Hadar, Steiner, Grant and Rose 1983, Hum Mov Sci 2:35: the swing of a
      // conversational nod or shake stays within 20 degrees.
      return [
        {
          type: "bend",
          bone: "head",
          axis: kind === "nod" ? "flexion" : "twist",
          minimum: -20,
          maximum: 20,
          during: stroke,
        },
      ];
    case "beckon":
    case "bow":
    case "cheer":
    case "chinLift":
    case "clap":
    case "fistPump":
    case "palmsUp":
    case "point":
    case "raiseHand":
    case "rubHands":
    case "shrug":
    case "slump":
    case "squareShoulders":
    case "stopPalm":
    case "thumbsDown":
    case "wave":
    default:
      return [];
  }
}

/** The gestures that move the hands, the head or the trunk. */
const KINDS: readonly IAutoMovieMotionHumanGestureStroke.Kind[] = [
  "wave",
  "raiseHand",
  "cheer",
  "stopPalm",
  "point",
  "palmsUp",
  "beckon",
  "clap",
  "rubHands",
  "palmsTogether",
  "touchFace",
  "pushGlasses",
  "scratchHead",
  "shrug",
  "nod",
  "shakeHead",
  "bow",
  "chinLift",
  "squareShoulders",
  "slump",
];

/** The face region each self-touch reaches. */
const TOUCHED = {
  touchFace: "forehead",
  pushGlasses: "noseBridge",
  scratchHead: "templeRight",
} as const;

/** What a point aims at, world metres. */
const GOAL: IAutoMovieVector3 = { x: 1.5, y: 2.2, z: 3 };
