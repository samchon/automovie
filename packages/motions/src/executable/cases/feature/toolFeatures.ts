import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  IAutoMovieAffordance,
  IAutoMovieBody,
  IAutoMovieMotionHumanGraspUse,
  IAutoMovieMotionHumanToolWork,
  IAutoMovieMotionPerformance,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { here } from "../../../internal/test/here";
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
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

const { FILM_SITE: SITE } = AutoMovieGeometryFilmToleranceOperations;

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
  /** What the tool does between two of its contacts. */
  readonly stroke: readonly IMotionFeaturePromise[];
}

/**
 * A tool taken up from a bench is brought to its work: the tool's working face
 * is on its work at each stroke's contact and makes its stroke in between.
 */
export function toolFeatures(stage: IToolStage = {}): readonly IMotionFeatureCase[] {
  return WORKS.map((row) => work(row, stage));
}

/** One tool, taken up from the bench, working at one point or in the pot. */
function work(
  row: IToolWorkCase,
  stage: IToolStage,
): IMotionFeatureCase {
  const { tool, point, line, spec, vessel, stroke } = row;
  return {
    name: `tool-${tool}`,
    location: here(),
    performers: [{ subject: "a", body: "m-average" }],
    get props() {
      const body: IAutoMovieBody = stage.tools?.[tool] ?? DEFAULT_TOOL_BODIES[tool];
      const props: IAutoMovieMotionPerformance.IProp[] = [
        toolCaseHeld(spec, BENCH, body, here()),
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
          location: here(),
          ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
        })
        .play({
          id: "pickUp",
          location: here(),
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
          location: here(),
          ...AutoMovieMotionHumanToolUse.useTool(params),
        });
    },
    promises: [
      ...stroke,
      {
        type: "contact",
        part: "rightHand",
        kind: "grip",
        with: "tool",
        open: true,
        during: STROKES,
      },
    ],
  };
}

/** From the first contact through the last, three whole cycles. */
const STROKES: IMotionFeatureCase.IBetween = { type: "between", from: "contact1", to: "contact4" };

const FACE: IMotionFeaturePoint = { type: "site", prop: "tool", site: "face" };

/** The tool's face is on a point of the world at every contact. */
function lands(point: IAutoMovieVector3): IMotionFeaturePromise {
  return {
    type: "meet", a: FACE, b: { type: "world", point },
    during: { type: "at", instants: ["contact1", "contact2", "contact3", "contact4"] },
  };
}

function pot(at: IAutoMovieVector3): IAutoMovieMotionPerformance.IProp {
  const location = here();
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

/** The far end of the cut, metres. */
const CUT_END: IAutoMovieVector3 = { x: -0.2, y: 0.85, z: 0.58 };

/** Metres of the cut from its near end to its far one. */
const CUT = 0.16;

/** Metres of the circle the spoon goes round in the pot. */
const STIR_RADIUS = 0.055;

/** Metres a palm on a handle of 15 mm radius moves in a quarter turn about its middle, at the least. */
const PALM_TURN = 0.02;

/** The work of each tool: explicit fixture spec, pickup grasp line and work point in world metres. */
const WORKS: readonly IToolWorkCase[] = [
  {
    tool: "hammer", point: { x: -0.2, y: 0.85, z: 0.5 }, line: "square", spec: HAMMER_CASE_SPEC,
    // The head is raised before each further blow.
    stroke: [
      lands({ x: -0.2, y: 0.85, z: 0.5 }),
      { type: "swings", point: FACE, along: { x: 0, y: 1, z: 0 }, count: 3, least: 0.1, during: STROKES },
    ],
  },
  {
    tool: "saw", point: { x: -0.2, y: 0.85, z: 0.5 }, line: "forearm", spec: SAW_CASE_SPEC,
    // The blade is pushed to the far end of the cut and drawn back over its whole length.
    stroke: [
      lands(CUT_END),
      { type: "swings", point: FACE, along: { x: 0, y: 0, z: -1 }, count: 3, least: CUT - SITE, during: STROKES },
    ],
  },
  {
    tool: "stir", point: { x: -0.15, y: 0.95, z: 0.4 }, line: "square", spec: SPOON_CASE_SPEC, vessel: true,
    // The bowl of the spoon goes round over the bottom, always as far from the middle.
    stroke: [
      { type: "circles", point: FACE, along: { x: 0, y: 1, z: 0 }, count: 3, during: STROKES },
      {
        type: "apart", on: "floor", a: FACE, b: { type: "site", prop: "pot", site: "inside" },
        minimum: STIR_RADIUS - SITE, maximum: STIR_RADIUS + SITE, during: STROKES,
      },
      { type: "meet", on: "surface", a: FACE, b: { type: "site", prop: "pot", site: "inside" }, during: STROKES },
    ],
  },
  {
    tool: "screwdriver", point: { x: -0.2, y: 1.15, z: 0.55 }, line: "forearm", spec: SCREWDRIVER_CASE_SPEC,
    // The tip stays in its slot while the hand turns round the handle and back.
    stroke: [
      { type: "meet", a: FACE, b: { type: "world", point: { x: -0.2, y: 1.15, z: 0.55 } }, during: STROKES },
      {
        type: "travel", point: { type: "region", region: "palmRight" },
        from: "ready", to: "contact1", minimum: PALM_TURN,
      },
      {
        type: "travel", point: { type: "region", region: "palmRight" },
        from: "contact1", to: { type: "share", from: "contact1", to: "contact2", share: 0.5 }, minimum: PALM_TURN,
      },
      {
        type: "travel", point: { type: "region", region: "palmRight" },
        from: "contact1", to: "contact2", maximum: SITE,
      },
    ],
  },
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
    stroke: {
      type: "trace",
      path: {
        type: "circle",
        radius: 0.055,
        turns: 1,
        start: "near",
        opening: { type: "site", entity: "pot", site: "rim" },
      },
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
