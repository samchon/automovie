import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanExpressive } from "../../../templates/expression/expressive/AutoMovieMotionHumanExpressive";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * Miming a wall. The palm goes to the wall's point, stays there through the
 * hold, and withdraws to where the arm began, so the hand travels out and back.
 */
export function expressiveFeatures(): readonly IMotionFeatureCase[] {
  return (["left", "right"] as const).map(
    (side): IMotionFeatureCase => ({
      name: `expressive-mime-wall-${side}`,
      performers: [{ subject: "a", body: "m-average" }],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        name: "mimeWall",
        template: AutoMovieMotionHumanExpressive.mimeWall,
        params: {
          side,
          wall: {
            type: "world",
            transform: { position: WALL, rotation: FACING_BACK },
          },
          approach: 0.8,
          hold: 1,
          recover: 0.8,
        },
      }).node,
      promises: [
        { type: "order", instants: ["wallTouched", "wallReleased"] },
        {
          type: "meet",
          a: { type: "joint", bone: side === "left" ? "leftHand" : "rightHand" },
          b: { type: "world", point: WALL },
          during: { type: "at", instants: ["wallTouched"] },
          within: AutoMovieCoreFilmTolerance.REFINEMENT,
        },
        { type: "end", base: "standing" },
      ],
    }),
  );
}

/** The wall point, at chest height half a metre ahead of the origin. */
const WALL: IAutoMovieVector3 = { x: 0, y: 1.2, z: 0.5 };

/** The frame's +Y out of the wall, toward the performer: a quarter turn about X. */
const FACING_BACK = {
  x: -Math.sin(Math.PI / 4),
  y: 0,
  z: 0,
  w: Math.cos(Math.PI / 4),
} as const;
