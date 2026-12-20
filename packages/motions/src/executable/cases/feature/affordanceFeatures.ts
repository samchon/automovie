import type {
  IAutoMovieMotionHumanOperate,
  IAutoMovieMotionHumanOperateInsert,
} from "@automovie/interface";

import { AutoMovieMotionHumanAffordance } from "../../../primitives/affordance/AutoMovieMotionHumanAffordance";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";
import { need } from "./need";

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
    operate("button", BUTTON, { type: "region", region: "indexTipRight" }, stage.button),
    operate("knob", KNOB, { type: "socket", socket: "gripRight" }, stage.knob),
    operate("drawer", DRAWER, { type: "socket", socket: "gripRight" }, stage.drawer),
    operate("door", DOOR, { type: "socket", socket: "gripRight" }, stage.door),
  ];
}

/** One hand operates one mechanism of the staged marks. */
function operate(
  label: string,
  mechanism: IStaged,
  hand: IMotionFeaturePoint,
  drive?: AutoMovieMotionHumanAffordance.IDrive,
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
      ...AutoMovieMotionHumanAffordance.operate(
        need(drive, `affordance-${label} needs authored mechanism drive, effector and target frame.`),
      ),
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

/** Where each part stands, in world metres, within the ADA hardware band. */
const BUTTON: IStaged = {
  kind: "button",
  at: { kind: "point", at: { x: -0.15, y: 1.1, z: 0.5 }, frame: "world" },
};

const KNOB: IStaged = {
  kind: "knob",
  at: { kind: "point", at: { x: -0.2, y: 0.95, z: 0.5 }, frame: "world" },
  turn: 90,
};

const DRAWER: IStaged = {
  kind: "slider",
  at: { kind: "point", at: { x: -0.15, y: 0.85, z: 0.5 }, frame: "world" },
  travel: 0.25,
};

const DOOR: IStaged = {
  kind: "hinge",
  at: { kind: "point", at: { x: -0.2, y: 1, z: 0.7 }, frame: "world" },
  hinge: {
    kind: "point",
    at: { x: 0.55, y: 1, z: 0.7 },
    frame: "world",
  },
  swing: 35,
};
