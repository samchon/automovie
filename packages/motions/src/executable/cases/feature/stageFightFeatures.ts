import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanTemplate,
  IAutoMovieMotionTarget,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanStageFight } from "../../../templates/activity/striking/AutoMovieMotionHumanStageFight";
import { AutoMovieMotionHumanReaction } from "../../../templates/expression/reaction/AutoMovieMotionHumanReaction";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * A staged blow lands where it is aimed: the hand's own skin meets the region
 * of the partner it is aimed at when the blow is ready. The partner stands
 * 0.52 m ahead facing the actor, as the bar-fight scene spaces them, and
 * reacts on the same ready.
 */
export function stageFightFeatures(): readonly IMotionFeatureCase[] {
  return [
    blow("slap", {
      blow: row(AutoMovieMotionHumanStageFight.slap, {
        target: on("b", "jawLeft"),
      }),
      react: row(AutoMovieMotionHumanReaction.slapped, {
        target: on("a", "palmRight"),
      }),
      hand: "palmRight",
      region: "jawLeft",
    }),
    blow("backhand", {
      blow: row(AutoMovieMotionHumanStageFight.backhand, {
        target: on("b", "jawRight"),
      }),
      react: row(AutoMovieMotionHumanReaction.slapped, {
        target: on("a", "palmRight"),
      }),
      hand: "handBackRight",
      region: "jawRight",
    }),
    blow("poke", {
      blow: row(AutoMovieMotionHumanStageFight.poke, {
        target: on("b", "sternum"),
        count: 2,
      }),
      react: row(AutoMovieMotionHumanReaction.leanBack, {
        target: on("a", "palmRight"),
      }),
      hand: "indexPadRight",
      region: "sternum",
    }),
    blow("shove", {
      blow: row(AutoMovieMotionHumanStageFight.shove, {
        target: on("b", "sternum"),
      }),
      react: row(AutoMovieMotionHumanReaction.leanBack, {
        target: on("a", "palmRight"),
      }),
      hand: "palmRight",
      region: "sternum",
    }),
  ];
}

/** One staged blow and the partner's reaction to it. */
function blow(
  name: string,
  staged: {
    blow: Row;
    react: Row;
    hand: AutoMovieHumanoidRegion;
    region: AutoMovieHumanoidRegion;
  },
): IMotionFeatureCase {
  return {
    name: `stagefight-${name}`,
    performers: [
      { subject: "a", body: "m-average" },
      {
        subject: "b",
        body: "m-average",
        at: { x: 0, y: 0, z: 0.52 },
        yaw: 180,
      },
    ],
    composition: {
      type: "parallel",
      parts: [
        staged.blow("a", name, "blow").node,
        staged.react("b", "reaction").sync({ of: "blow", event: "ready" }).node,
      ],
    },
    promises: [
      {
        type: "meet",
        a: { type: "region", subject: "a", region: staged.hand },
        b: { type: "region", subject: "b", region: staged.region },
        during: {
          type: "at",
          instants: [{ type: "event", subject: "a", event: "ready", action: name }],
        },
      },
    ],
  };
}

/** A row of a template with its parameters, added to a new chain of a subject. */
type Row = (
  subject: string,
  name: string,
  anchor?: string,
) => AutoMovieMotionHumanChain;

/** One template with its parameters, each checked against the other. */
function row<P extends object>(
  template: IAutoMovieMotionHumanTemplate<P>,
  params: P,
): Row {
  return (subject, name, anchor) =>
    AutoMovieMotionHumanChain.subject(subject).play({
      name,
      ...(anchor === undefined ? {} : { anchor }),
      template,
      params,
    });
}

/** A person's region as a target. */
function on(
  subject: string,
  region: AutoMovieHumanoidRegion,
): IAutoMovieMotionTarget {
  return { kind: "person", subject, region };
}
