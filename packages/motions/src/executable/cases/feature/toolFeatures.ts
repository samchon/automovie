import type {
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanToolWork,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieMotionHumanTool } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanTool";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import { AutoMovieMotionHumanToolUse } from "../../../templates/interaction/handling/AutoMovieMotionHumanToolUse";
import { toolCaseHeld } from "../internal/toolCaseHeld";
import { toolCasePot } from "../internal/toolCasePot";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";

/**
 * A tool taken up from a bench is brought to its work: the tool's working face
 * meets the work at each stroke's contact.
 */
export function toolFeatures(): readonly IMotionFeatureCase[] {
  return WORKS.map(([tool, point]) => work(tool, point));
}

/** One tool, taken up from the bench, working at one point or in the pot. */
function work(
  tool: IAutoMovieMotionHumanToolWork.Kind,
  point: IAutoMovieVector3,
): IMotionFeatureCase {
  const stirring: boolean = tool === "stir";
  const params: AutoMovieMotionHumanTool.ICycles = {
    tool, side: "right", count: 4,
    prop: "tool",
    on: stirring
      ? { type: "site", entity: "pot", site: "inside" }
      : { type: "world", transform: { position: point, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
  };
  const props: IAutoMovieMotionHumanProp[] = [toolCaseHeld(tool, BENCH)];
  if (stirring)
    props.push(toolCasePot({ x: point.x, y: point.y - 0.1, z: point.z }));
  const worked: IMotionFeaturePoint = stirring
    ? { type: "site", prop: "pot", site: "inside" }
    : { type: "world", point };
  return {
    name: `tool-${tool}`,
    location: { file: "packages/motions/src/executable/cases/feature/toolFeatures.ts", line: 46, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    props,
    composition: AutoMovieMotionHumanChain.subject("a")
      .play({
        id: "stand",
        location: { file: "packages/motions/src/executable/cases/feature/toolFeatures.ts", line: 52, column: 9 },
        ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
      })
      .play({
        id: "pickUp",
        location: { file: "packages/motions/src/executable/cases/feature/toolFeatures.ts", line: 57, column: 9 },
        ...AutoMovieMotionHumanHandling.pickUp({
          prop: "tool",
          handle: "grip",
          hand: "right",
          use: {
            tip: "face",
            line: tool === "saw" || tool === "screwdriver" ? "forearm" : "square",
          },
        }),
      })
      .play({
        id: "useTool",
        location: { file: "packages/motions/src/executable/cases/feature/toolFeatures.ts", line: 70, column: 9 },
        ...AutoMovieMotionHumanToolUse.useToolPlaying(params),
      }),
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

/** The work of each tool: the point it meets, world metres. */
const WORKS: readonly [IAutoMovieMotionHumanToolWork.Kind, IAutoMovieVector3][] =
  [
    ["hammer", { x: -0.2, y: 0.85, z: 0.5 }],
    ["saw", { x: -0.2, y: 0.85, z: 0.5 }],
    ["stir", { x: -0.15, y: 0.95, z: 0.4 }],
    ["screwdriver", { x: -0.2, y: 1.15, z: 0.55 }],
  ];

/** Where each tool's butt lies on the bench beside the right hand. */
const BENCH: IAutoMovieVector3 = { x: -0.2, y: 0.9, z: 0.3 };
