import type {
  IAutoMovieAffordance,
  IAutoMovieBody,
  IAutoMovieCompilerLocation,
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
import { rigidCaptureProp } from "../internal/rigidCaptureProp";
import { toolCaseContact } from "../internal/toolCaseContact";
import { need } from "./need";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";

interface IToolStage {
  tools?: Partial<Record<IAutoMovieMotionHumanToolWork.Kind, IAutoMovieBody>>;
  lift?: number;
  cycles?: Partial<Record<IAutoMovieMotionHumanToolWork.Kind, AutoMovieMotionHumanTool.ICycles>>;
}

/**
 * A tool taken up from a bench is brought to its work: the tool's working face
 * meets the work at each stroke's contact.
 */
export function toolFeatures(stage: IToolStage = {}): readonly IMotionFeatureCase[] {
  return WORKS.map(([tool, point]) => work(tool, point, stage));
}

/** One tool, taken up from the bench, working at one point or in the pot. */
function work(
  tool: IAutoMovieMotionHumanToolWork.Kind,
  point: IAutoMovieVector3,
  stage: IToolStage,
): IMotionFeatureCase {
  const stirring: boolean = tool === "stir";
  const worked: IMotionFeaturePoint = stirring
    ? { type: "site", prop: "pot", site: "inside" }
    : { type: "world", point };
  return {
    name: `tool-${tool}`,
    location: { file: "packages/motions/src/executable/cases/feature/toolFeatures.ts", line: 53, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    get props() {
      const body = need(stage.tools?.[tool], `Tool ${tool} needs a measured rigid body.`);
      const props: IAutoMovieMotionPerformance.IProp[] = [heldTool(tool, BENCH, body)];
      if (stirring)
        props.push(pot({ x: point.x, y: point.y - 0.1, z: point.z }));
      return props;
    },
    get composition() {
      const lift = need(stage.lift, `tool-${tool} needs authored pickup lift in metres.`);
      const params = need(stage.cycles?.[tool], `tool-${tool} needs authored cycleSeconds and ${tool} stroke geometry.`);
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
            use: {
              tip: "face",
              line: tool === "saw" || tool === "screwdriver" ? "forearm" : "square",
            },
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

function heldTool(
  kind: IAutoMovieMotionHumanToolWork.Kind,
  at: IAutoMovieVector3,
  body: IAutoMovieBody,
): IAutoMovieMotionPerformance.IProp {
  const x: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  const y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
  const face: IAutoMovieAffordance =
    kind === "hammer"
      ? toolCaseContact("face", "surface", { x: 0, y: 0.285, z: 0.055 }, z, x)
      : kind === "saw"
        ? toolCaseContact("face", "ledge", { x: 0, y: 0.2, z: 0.05 }, z, y)
        : kind === "screwdriver"
          ? toolCaseContact("face", "surface", { x: 0, y: 0.3, z: 0 }, y, x)
          : toolCaseContact("face", "surface", { x: 0, y: 0.27, z: 0.001 }, z, x);
  return rigidCaptureProp(
    {
      id: "tool",
      location: { file: "packages/motions/src/executable/cases/feature/toolFeatures.ts", line: 127, column: 7 },
      frame: { position: at, rotation: QUARTER_X },
      points: {},
    },
    `tool-${kind}`,
    body,
    [
      {
        id: "handle",
        material: "wood",
        transform: { position: { x: 0, y: 0.15, z: 0 }, rotation: IDENTITY },
        kind: "capsule",
        radius: 0.015,
        halfLength: 0.135,
      },
    ],
    [
      toolCaseContact("grip", "handle", { x: 0, y: 0.06, z: 0 }, { x: 0, y: 0, z: -1 }, y, {
        grip: "power",
        aperture: 0.03,
        length: 0.1,
      }),
      face,
    ],
  );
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
const QUARTER_X: IAutoMovieQuaternion = { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 };

/** The work of each tool: the point it meets, world metres. */
const WORKS: readonly [IAutoMovieMotionHumanToolWork.Kind, IAutoMovieVector3][] = [
  ["hammer", { x: -0.2, y: 0.85, z: 0.5 }],
  ["saw", { x: -0.2, y: 0.85, z: 0.5 }],
  ["stir", { x: -0.15, y: 0.95, z: 0.4 }],
  ["screwdriver", { x: -0.2, y: 1.15, z: 0.55 }],
];

/** Where each tool's butt lies on the bench beside the right hand. */
const BENCH: IAutoMovieVector3 = { x: -0.2, y: 0.9, z: 0.3 };
