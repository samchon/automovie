import { AutoMovieCoreQuaternion } from "@automovie/core";
import type { IAutoMovieMotionHumanProp } from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanGroup } from "../../../primitives/human/authoring/group/AutoMovieMotionHumanGroup";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * Four people watch one focus and each shows a different reaction to the same
 * cue. Every one of them reacts, strokes and settles in that order.
 */
export function groupFeatures(): readonly IMotionFeatureCase[] {
  return [
    {
      name: "group-react-to-cue",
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
      composition: {
        type: "parallel",
        parts: REACTIONS.map(
          (reaction: string) =>
            AutoMovieMotionHumanChain.subject(reaction)
              .play({
                name: "react",
                anchor: reaction,
                params: {
                  reaction,
                  target: { kind: "prop", subject: "focus", point: "centre" },
                },
                template: AutoMovieMotionHumanGroup.reactToCue,
              })
              .sync({ of: "ball", event: "score" }).node,
        ),
      },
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
const REACTIONS: readonly string[] = ["cheer", "deject", "startle", "brace"];

/** The focus the four watch, ahead and above them, with a point to look at. */
function focus(): IAutoMovieMotionHumanProp {
  return {
    subject: "focus",
    frame: {
      position: { x: 0, y: 1.4, z: 3.75 },
      rotation: AutoMovieCoreQuaternion.identity(),
    },
    points: {
      centre: {
        point: { x: 0, y: 0, z: 0 },
        normal: { x: 0, y: 0, z: -1 },
      },
    },
  };
}
