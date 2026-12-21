import type {
  IAutoMovieAffordance,
  IAutoMovieBody,
  IAutoMovieCompilerLocation,
  IAutoMovieMotionHumanGraspUse,
  IAutoMovieMotionHumanToolWork,
  IAutoMovieMotionPerformance,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieMotionHumanTool } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanTool";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import { AutoMovieMotionHumanToolUse } from "../../../templates/interaction/handling/AutoMovieMotionHumanToolUse";
import { toolCaseContact } from "../internal/toolCaseContact";
import {
  HAMMER_CASE_SPEC,
  type IToolCaseSpec,
  SAW_CASE_SPEC,
  SCREWDRIVER_CASE_SPEC,
  SPOON_CASE_SPEC,
  toolCaseHeld,
} from "../internal/toolCaseHeld";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";

interface IToolStage {
  tools?: Partial<Record<IAutoMovieMotionHumanToolWork.Kind, IAutoMovieBody>>;
  lift?: number;
  pickUp?: Pick<AutoMovieMotionHumanHandling.IPickUp, "reach" | "gripClosed" | "liftOff" | "lifted">;
  cycles?: Partial<Record<IAutoMovieMotionHumanToolWork.Kind, AutoMovieMotionHumanTool.ICycles>>;
}

interface IToolWorkCase {
  readonly tool: IAutoMovieMotionHumanToolWork.Kind;
  readonly point: IAutoMovieVector3;
  readonly line: IAutoMovieMotionHumanGraspUse.IUse["line"];
  readonly spec: IToolCaseSpec;
  readonly vessel?: true;
}

/**
 * A tool taken up from a bench is brought to its work: the tool's working face
 * meets the work at each stroke's contact.
 */
export function toolFeatures(stage: IToolStage = {}): readonly IMotionFeatureCase[] {
  return WORKS.map((row) => work(row, stage));
}

/** One tool, taken up from the bench, working at one point or in the pot. */
function work(
  row: IToolWorkCase,
  stage: IToolStage,
): IMotionFeatureCase {
  const { tool, point, line, spec, vessel } = row;
  const worked: IMotionFeaturePoint = vessel
    ? { type: "site", prop: "pot", site: "inside" }
    : { type: "world", point };
  return {
    name: `tool-${tool}`,
    location: { file: "packages/motions/src/executable/cases/feature/toolFeatures.ts", line: 53, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    get props() {
      const body: IAutoMovieBody = stage.tools?.[tool] ?? DEFAULT_TOOL_BODIES[tool];
      const props: IAutoMovieMotionPerformance.IProp[] = [
        toolCaseHeld(spec, BENCH, body, {
          file: "packages/motions/src/executable/cases/feature/toolFeatures.ts",
          line: 60,
          column: 9,
        }),
      ];
      if (vessel)
        props.push(pot({ x: point.x, y: point.y - 0.1, z: point.z }));
      return props;
    },
    get composition() {
      const lift: number = stage.lift ?? DEFAULT_LIFT;
      const pickUpTiming = stage.pickUp ?? DEFAULT_PICK_UP;
      const params: AutoMovieMotionHumanTool.ICycles = stage.cycles?.[tool] ?? DEFAULT_CYCLES[tool];
      return AutoMovieMotionHumanChain.subject("a")
        .play({
          id: "stand",
          location: { file: "packages/motions/src/executable/cases/feature/toolFeatures.ts", line: 65, column: 9 },
          ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
        })
        .play({
          id: "pickUp",
          location: { file: "packages/motions/src/executable/cases/feature/toolFeatures.ts", line: 70, column: 9 },
          ...AutoMovieMotionHumanHandling.pickUp({
            prop: "tool",
            handle: "grip",
            hand: "right",
            lift,
            ...pickUpTiming,
            use: { tip: "face", line },
          }),
        })
        .play({
          id: "useTool",
          location: { file: "packages/motions/src/executable/cases/feature/toolFeatures.ts", line: 83, column: 9 },
          ...AutoMovieMotionHumanToolUse.useToolPlaying(params),
        });
    },
    promises: [
      {
        type: "meet",
        a: { type: "site", prop: "tool", site: "face" },
        b: worked,
        during: {
          type: "at",
          instants: ["contact1", "contact2", "contact3", "contact4"],
        },
      },
      {
        type: "contact",
        part: "rightHand",
        kind: "grip",
        with: "tool",
        open: true,
        during: { type: "at", instants: ["contact1"] },
      },
    ],
  };
}

function pot(at: IAutoMovieVector3): IAutoMovieMotionPerformance.IProp {
  const location: IAutoMovieCompilerLocation = { file: "packages/motions/src/executable/cases/feature/toolFeatures.ts", line: 154, column: 3 };
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const x: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  const contacts: readonly IAutoMovieAffordance[] = [
    toolCaseContact("rim", "surface", { x: 0, y: 0.2, z: 0 }, up, x, { width: 0.24, depth: 0.24 }),
    toolCaseContact("inside", "surface", { x: 0, y: 0.005, z: 0 }, up, x, { width: 0.23, depth: 0.23 }),
  ];
  return {
    id: "pot",
    location,
    frame: { position: at, rotation: IDENTITY },
    points: {},
    fixed: true,
    subject: {
      type: "supplied-model",
      id: "pot",
      location,
      source: {
        type: "rig",
        entity: {
          profile: null,
          rig: {
            id: "pot",
            bones: [{
              bone: "pot",
              parent: null,
              joint: { type: "fixed" },
              rest: { translation: { x: 0, y: 0, z: 0 }, rotation: IDENTITY, scale: { x: 1, y: 1, z: 1 } },
            }],
          },
          bodies: [],
          slots: [],
          effectors: [],
          sites: contacts.map((affordance) => ({ id: affordance.id, link: "pot", affordance })),
        },
      },
    },
  };
}

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/** The work of each tool: explicit fixture spec, pickup grasp line and work point in world metres. */
const WORKS: readonly IToolWorkCase[] = [
  { tool: "hammer", point: { x: -0.2, y: 0.85, z: 0.5 }, line: "square", spec: HAMMER_CASE_SPEC },
  { tool: "saw", point: { x: -0.2, y: 0.85, z: 0.5 }, line: "forearm", spec: SAW_CASE_SPEC },
  { tool: "stir", point: { x: -0.15, y: 0.95, z: 0.4 }, line: "square", spec: SPOON_CASE_SPEC, vessel: true },
  { tool: "screwdriver", point: { x: -0.2, y: 1.15, z: 0.55 }, line: "forearm", spec: SCREWDRIVER_CASE_SPEC },
];

/** Where each tool's butt lies on the bench beside the right hand. */
const BENCH: IAutoMovieVector3 = { x: -0.2, y: 0.9, z: 0.3 };

function world(position: IAutoMovieVector3) {
  return { type: "world" as const, transform: { position, rotation: IDENTITY } };
}

/** Synthetic authored rigid body parameters for the four hand-tool fixtures. */
const DEFAULT_TOOL_BODIES: Readonly<Record<IAutoMovieMotionHumanToolWork.Kind, IAutoMovieBody>> = {
  hammer: { mass: 0.675, centerOfMass: { x: 0, y: 0.22, z: 0.01 } },
  saw: { mass: 0.45, centerOfMass: { x: 0, y: 0.18, z: 0.02 } },
  stir: { mass: 0.06, centerOfMass: { x: 0, y: 0.14, z: 0 } },
  screwdriver: { mass: 0.14, centerOfMass: { x: 0, y: 0.14, z: 0 } },
};

const DEFAULT_LIFT: number = 0.08;

const DEFAULT_PICK_UP: NonNullable<IToolStage["pickUp"]> = {
  reach: 0.35,
  gripClosed: 0.12,
  liftOff: 0.25,
  lifted: 0.3,
};

/** Synthetic authored four-cycle tool inputs with explicit approach and recovery seconds. */
const DEFAULT_CYCLES: Readonly<Record<IAutoMovieMotionHumanToolWork.Kind, AutoMovieMotionHumanTool.ICycles>> = {
  hammer: {
    prop: "tool",
    side: "right",
    on: world({ x: -0.2, y: 0.85, z: 0.5 }),
    count: 4,
    cycleSeconds: 0.5,
    stroke: { type: "pivot", angle: 70 },
    approach: 0.4,
    recover: 0.4,
  },
  saw: {
    prop: "tool",
    side: "right",
    on: world({ x: -0.2, y: 0.85, z: 0.5 }),
    stroke: {
      type: "between",
      from: world({ x: -0.2, y: 0.85, z: 0.42 }),
      to: world({ x: -0.2, y: 0.85, z: 0.58 }),
    },
    count: 4,
    cycleSeconds: 0.6,
    approach: 0.4,
    recover: 0.4,
  },
  stir: {
    prop: "tool",
    side: "right",
    on: { type: "site", entity: "pot", site: "inside" },
    stroke: { type: "trace", path: { type: "circle", radius: 0.055, turns: 1, start: "near" } },
    offset: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: Math.sin((112.5 * Math.PI) / 360), y: 0, z: 0, w: Math.cos((112.5 * Math.PI) / 360) },
    },
    count: 4,
    cycleSeconds: 0.7,
    approach: 0.4,
    recover: 0.4,
  },
  screwdriver: {
    prop: "tool",
    side: "right",
    on: world({ x: -0.2, y: 1.15, z: 0.55 }),
    stroke: { type: "twist", angle: 90 },
    count: 4,
    cycleSeconds: 0.5,
    approach: 0.4,
    recover: 0.4,
  },
};
