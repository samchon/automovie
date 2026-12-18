import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanThrowing } from "../../../templates/activity/sport/AutoMovieMotionHumanThrowing";
import { THROW_CASE_BALL } from "../THROW_CASE_BALL";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * A ball held in the right hand is thrown at a mark by each style: the hand
 * holds it until the release and has let it go by the end, and the ball
 * leaves from the hand's grip.
 */
export function throwFeatures(): readonly IMotionFeatureCase[] {
  return STYLES.map(
    ([style, mark]): IMotionFeatureCase => ({
      name: `throw-${style}`,
      performers: [{ subject: "a", body: "m-average" }],
      props: [THROW_CASE_BALL],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        name: "throwObject",
        template: AutoMovieMotionHumanThrowing.throwBall,
        params: { style, ball: THROW_CASE_BALL.subject, target: mark, side: "right" },
      }).node,
      promises: [
        {
          type: "order",
          instants: [
            { type: "event", subject: "a", event: "release", action: "throwObject" },
            { type: "film", bound: "end" },
          ],
        },
        {
          type: "contact",
          part: "rightHand",
          kind: "grip",
          with: THROW_CASE_BALL.subject,
          open: true,
          during: {
            type: "at",
            instants: [{ type: "film", bound: "start" }],
          },
        },
        {
          type: "contact",
          part: "rightHand",
          kind: "grip",
          with: THROW_CASE_BALL.subject,
          open: false,
          during: { type: "at", instants: [{ type: "film", bound: "end" }] },
        },
      ],
    }),
  );
}

/** The marks the styles throw at, world metres, a chest's height ahead. */
const STYLES: readonly (readonly [
  AutoMovieMotionHumanThrowing.IStyledThrow["style"],
  IAutoMovieVector3,
])[] = [
  ["overarm", { x: 0, y: 1.3, z: 5.5 }],
  ["underarm", { x: 0, y: 1.3, z: 3.5 }],
  ["toss", { x: 0, y: 1.3, z: 2 }],
];
