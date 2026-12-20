import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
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
      location: { file: "packages/motions/src/executable/cases/feature/expressiveFeatures.ts", line: 16, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "mimeWall",
        location: { file: "packages/motions/src/executable/cases/feature/expressiveFeatures.ts", line: 20, column: 9 },
        ...AutoMovieMotionHumanExpressive.mimeWall({
          side,
          wall: {
            type: "world",
            transform: { position: WALL, rotation: FACING_BACK },
          },
          approach: 0.8,
          hold: 1,
          recover: 0.8,
        }),
      }),
      promises: [
        { type: "order", instants: ["wallTouched", "wallReleased"] },
        {
          // The palm is on the wall's point while the hold starts and ends.
          type: "meet",
          a: { type: "socket", socket: side === "left" ? "palmLeft" : "palmRight" },
          b: { type: "world", point: WALL },
          during: { type: "at", instants: ["wallTouched", "wallReleased"] },
          within: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        },
        {
          // The wrist leaves its entry place for the wall and comes back.
          type: "travel",
          point: { type: "joint", bone: side === "left" ? "leftHand" : "rightHand" },
          from: { type: "film", bound: "start" },
          to: "wallTouched",
          minimum: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
        },
        {
          type: "travel",
          point: { type: "joint", bone: side === "left" ? "leftHand" : "rightHand" },
          from: "wallReleased",
          to: { type: "film", bound: "end" },
          minimum: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
        },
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
