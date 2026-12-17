import type {
  IAutoMovieMotionHumanTemplate,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanCourt } from "../../../templates/activity/sport/AutoMovieMotionHumanCourt";
import { THROW_CASE_BALL } from "../THROW_CASE_BALL";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * A shooter holding the ball shoots it at the rim, off two feet in a jump shot
 * and in a layup: the events come in order, both feet are off the floor at the
 * release, and the hand has let the ball go by the follow-through.
 */
export function courtFeatures(): readonly IMotionFeatureCase[] {
  return [
    shot("court-jump-shot", "jumpShot", AutoMovieMotionHumanCourt.jumpShot),
    shot("court-layup", "layup", AutoMovieMotionHumanCourt.layup),
  ];
}

/** One shot at the rim from quiet standing with the ball in the right hand. */
function shot(
  name: string,
  action: string,
  template: IAutoMovieMotionHumanTemplate<{ prop: string; at: IAutoMovieVector3 }>,
): IMotionFeatureCase {
  const at = (event: string): IMotionFeatureCase.IEvent => ({
    type: "event",
    subject: "a",
    event,
    action,
  });
  return {
    name,
    performers: [{ subject: "a", body: "m-average" }],
    props: [THROW_CASE_BALL],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      name: action,
      template,
      params: { prop: THROW_CASE_BALL.subject, at: RIM },
    }).node,
    promises: [
      {
        type: "order",
        instants: [at("gather"), at("takeoff"), at("release"), at("follow")],
      },
      {
        type: "height",
        bones: ["leftFoot", "rightFoot"],
        during: { type: "at", instants: [at("release")] },
        minimum: 0,
      },
      {
        type: "contact",
        part: "rightHand",
        kind: "grip",
        with: THROW_CASE_BALL.subject,
        open: false,
        during: { type: "at", instants: [at("follow")] },
      },
    ],
  };
}

/** The rim's centre, world metres: 3.05 m high (FIBA Official Basketball Rules), 4 m ahead. */
const RIM: IAutoMovieVector3 = { x: 0, y: 3.05, z: 4 };
