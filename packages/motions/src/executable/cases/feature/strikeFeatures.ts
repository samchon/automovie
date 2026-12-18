import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanStrike } from "../../../templates/activity/striking/AutoMovieMotionHumanStrike";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * A bare-handed strike launches, lands its fist on the region it was aimed at
 * and returns to the guard; a person beyond the arm and the step of the stance
 * is refused with the axis that names the elbow.
 */
export function strikeFeatures(): readonly IMotionFeatureCase[] {
  return [
    {
      name: "strike-punch-straight",
      performers: [
        { subject: "a", body: "m-average" },
        { subject: "b", body: "m-average", at: { x: 0, y: 0, z: 0.9 }, yaw: 180 },
      ],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        name: "punch",
        template: AutoMovieMotionHumanStrike.punch,
        params: {
          technique: "straight",
          at: { kind: "person", subject: "b", region: "sternum" },
        },
      }).node,
      promises: [
        {
          type: "order",
          instants: [
            { type: "event", subject: "a", event: "launch", action: "punch" },
            { type: "event", subject: "a", event: "impact", action: "punch" },
            { type: "event", subject: "a", event: "recovered", action: "punch" },
          ],
        },
        {
          type: "meet",
          a: { type: "socket", subject: "a", socket: "fistLeft" },
          b: { type: "region", subject: "b", region: "sternum" },
          during: {
            type: "at",
            instants: [{ type: "event", subject: "a", event: "impact", action: "punch" }],
          },
        },
      ],
    },
    {
      name: "strike-punch-beyond-reach",
      performers: [
        { subject: "a", body: "m-average" },
        { subject: "b", body: "m-average", at: { x: 5, y: 0, z: 0 }, yaw: 270 },
      ],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        name: "punch",
        template: AutoMovieMotionHumanStrike.punch,
        params: {
          technique: "straight",
          at: { kind: "person", subject: "b", region: "sternum" },
        },
      }).node,
      promises: [{ type: "refuse", axis: "elbow" }],
    },
  ];
}
