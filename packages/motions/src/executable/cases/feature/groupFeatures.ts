import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieMotionPerformance } from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanGroup } from "../../../primitives/human/authoring/group/AutoMovieMotionHumanGroup";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

type Reaction = (typeof REACTIONS)[number];

interface IGroupStage {
  reactions?: Partial<Record<Reaction, Omit<AutoMovieMotionHumanGroup.IReaction, "reaction" | "target">>>;
}

/**
 * Four people watch one focus and each shows a different reaction to the same
 * cue. Every one of them reacts, strokes and settles in that order.
 */
export function groupFeatures(stage: IGroupStage = {}): readonly IMotionFeatureCase[] {
  return [
    {
      name: "group-react-to-cue",
      location: { file: "packages/motions/src/executable/cases/feature/groupFeatures.ts", line: 17, column: 7 },
      performers: REACTIONS.map(
        (reaction: string, index: number): IMotionFeatureCase.IPerformer => ({
          subject: reaction,
          body: "m-average",
          at: { x: (index - 1.5) * 0.9, y: 0, z: 0 },
          yaw: 0,
        }),
      ),
      props: [focus()],
      cues: { ball: [{ name: "score", time: 0.25 }] },
      composition: REACTIONS.map(
        (reaction) =>
          AutoMovieMotionHumanChain.subject(reaction)
            .play({
              id: "react",
              location: { file: "packages/motions/src/executable/cases/feature/groupFeatures.ts", line: 33, column: 15 },
              ...AutoMovieMotionHumanGroup.reactToCue({
                ...(stage.reactions?.[reaction] ?? DEFAULT_REACTIONS[reaction]),
                reaction,
                target: { kind: "prop", subject: "focus", point: "centre" },
              }),
            })
            .sync({ type: "cue", track: "ball", event: "score", index: 0 }),
      ),
      promises: REACTIONS.map(
        (reaction: string): IMotionFeaturePromise => ({
          type: "order",
          instants: ["reaction", "strokeStart", "strokeEnd", "reactionSettled"].map(
            (event: string): IMotionFeatureCase.IEvent => ({
              type: "event",
              subject: reaction,
              event,
              action: "react",
            }),
          ),
        }),
      ),
    },
  ];
}

/** The four reactions, one person each. */
const REACTIONS = ["cheer", "deject", "startle", "brace"] as const;

const REACTION_CLOCK: AutoMovieMotionHumanGroup.IReaction["clock"] = {
  phases: [
    { name: "prepare", length: 0.25, fixed: true },
    { name: "strokeStart", length: 0.4, fixed: true },
    { name: "strokeEnd", length: 0.35, fixed: true },
  ],
};

const DEFAULT_REACTIONS: Readonly<Record<Reaction, Omit<AutoMovieMotionHumanGroup.IReaction, "reaction" | "target">>> = {
  cheer: { clock: REACTION_CLOCK, operations: [], latency: 0.18 },
  deject: { clock: REACTION_CLOCK, operations: [], latency: 0.22, recruit: "head" },
  startle: { clock: REACTION_CLOCK, operations: [], latency: 0.15 },
  brace: { clock: REACTION_CLOCK, operations: [], latency: 0.2 },
};

/** The focus the four watch, ahead and above them, with a point to look at. */
function focus(): IAutoMovieMotionPerformance.IProp {
  return {
    id: "focus",
    location: { file: "packages/motions/src/executable/cases/feature/groupFeatures.ts", line: 65, column: 5 },
    frame: {
      position: { x: 0, y: 1.4, z: 3.75 },
      rotation: AutoMovieGeometryQuaternion.identity(),
    },
    points: {
      centre: {
        point: { x: 0, y: 0, z: 0 },
        normal: { x: 0, y: 0, z: -1 },
      },
    },
  };
}
