import type {
  IAutoMovieMotionHumanOperate,
  IAutoMovieMotionHumanOperateInsert,
} from "@automovie/interface";

import { AutoMovieMotionHumanAffordance } from "../../../primitives/affordance/AutoMovieMotionHumanAffordance";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";

interface IAffordanceStage {
  button?: AutoMovieMotionHumanAffordance.IDrive;
  knob?: AutoMovieMotionHumanAffordance.IDrive;
  drawer?: AutoMovieMotionHumanAffordance.IDrive;
  door?: AutoMovieMotionHumanAffordance.IDrive;
}

/**
 * A hand reaches a part, moves it through its stroke and lets go, and meets the
 * part where the mechanism was declared.
 */
export function affordanceFeatures(stage: IAffordanceStage = {}): readonly IMotionFeatureCase[] {
  return [
    operate("button", BUTTON, { type: "region", region: "indexTipRight" }, stage.button ?? DEFAULT_BUTTON),
    operate("knob", KNOB, { type: "socket", socket: "gripRight" }, stage.knob ?? DEFAULT_KNOB),
    operate("drawer", DRAWER, { type: "socket", socket: "gripRight" }, stage.drawer ?? DEFAULT_DRAWER),
    operate("door", DOOR, { type: "socket", socket: "gripRight" }, stage.door ?? DEFAULT_DOOR),
  ];
}

/** One hand operates one mechanism of the staged marks. */
function operate(
  label: string,
  mechanism: IStaged,
  hand: IMotionFeaturePoint,
  drive: AutoMovieMotionHumanAffordance.IDrive,
): IMotionFeatureCase {
  if (mechanism.at.kind !== "point")
    throw new Error("A staged mark is a point");
  return {
    name: `affordance-${label}`,
    location: { file: "packages/motions/src/executable/cases/feature/affordanceFeatures.ts", line: 34, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "operate",
      location: { file: "packages/motions/src/executable/cases/feature/affordanceFeatures.ts", line: 38, column: 7 },
      ...AutoMovieMotionHumanAffordance.operate(drive),
    }),
    promises: [
      {
        type: "order",
        instants: ["ready", "strokeStart", "strokeEnd", "relax"],
      },
      {
        type: "meet",
        a: hand,
        b: { type: "world", point: mechanism.at.at },
        during: { type: "at", instants: ["ready"] },
      },
    ],
  };
}

/** A part that moves where it stands, not one inserted into another. */
type IStaged = Exclude<
  IAutoMovieMotionHumanOperate.IMechanism,
  IAutoMovieMotionHumanOperateInsert.IMechanism
>;

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;

/** Where each part stands, in world metres, within the ADA hardware band. */
const BUTTON: IStaged = {
  kind: "button",
  at: { kind: "point", at: { x: -0.15, y: 1.1, z: 0.5 }, frame: "world" },
};

const KNOB: IStaged = {
  kind: "knob",
  at: { kind: "point", at: { x: -0.2, y: 1.05, z: 0.35 }, frame: "world" },
  turn: 90,
};

const DRAWER: IStaged = {
  kind: "slider",
  at: { kind: "point", at: { x: -0.2, y: 1, z: 0.32 }, frame: "world" },
  travel: 0.25,
};

const DOOR: IStaged = {
  kind: "hinge",
  at: { kind: "point", at: { x: -0.25, y: 1.15, z: 0.5 }, frame: "world" },
  hinge: {
    kind: "point",
    at: { x: 0.5, y: 1.15, z: 0.5 },
    frame: "world",
  },
  swing: 35,
};

/** Synthetic authored drive inputs matching the staged ADA hardware marks. */
const DEFAULT_BUTTON: AutoMovieMotionHumanAffordance.IDrive = {
  type: "drive",
  target: { type: "world", transform: { position: { x: -0.15, y: 1.1, z: 0.5 }, rotation: IDENTITY } },
  effector: { type: "hand", side: "right", surface: "indexTip" },
  mechanism: { type: "press", travel: 0.01 },
  reach: 0.35,
  stroke: 0.2,
  relax: 0.35,
};

const DEFAULT_KNOB: AutoMovieMotionHumanAffordance.IDrive = {
  type: "drive",
  target: { type: "world", transform: { position: { x: -0.2, y: 1.05, z: 0.35 }, rotation: IDENTITY } },
  effector: { type: "hand", side: "right", surface: "grip" },
  mechanism: { type: "turn", angle: 90 },
  reach: 0.35,
  gripClosed: 0.14,
  stroke: 0.45,
  relax: 0.35,
};

const DEFAULT_DRAWER: AutoMovieMotionHumanAffordance.IDrive = {
  type: "drive",
  target: { type: "world", transform: { position: { x: -0.2, y: 1, z: 0.32 }, rotation: IDENTITY } },
  effector: { type: "hand", side: "right", surface: "grip" },
  mechanism: { type: "slide", travel: 0.25 },
  reach: 0.35,
  gripClosed: 0.14,
  stroke: 0.55,
  relax: 0.35,
};

const DEFAULT_DOOR: AutoMovieMotionHumanAffordance.IDrive = {
  type: "drive",
  target: { type: "world", transform: { position: { x: -0.25, y: 1.15, z: 0.5 }, rotation: IDENTITY } },
  effector: { type: "hand", side: "right", surface: "grip" },
  mechanism: { type: "swing", angle: -35, hinge: { type: "world",
    transform: { position: { x: 0.5, y: 1.15, z: 0.5 }, rotation: IDENTITY } } },
  reach: 0.4,
  gripClosed: 0.14,
  stroke: 0.65,
  relax: 0.4,
};
