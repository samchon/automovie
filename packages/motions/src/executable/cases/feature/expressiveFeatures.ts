import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryTransform } from "@automovie/geometry";
import type { AutoMovieHumanSide, IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanExpressive } from "../../../templates/expression/expressive/AutoMovieMotionHumanExpressive";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import { signFeatures } from "./signFeatures";

/** Miming a wall, and signing. */
export function expressiveFeatures(): readonly IMotionFeatureCase[] {
  return [...mimedWalls(), ...signFeatures()];
}

/**
 * Miming a wall. The palm goes to the wall's point, stays there through the
 * hold, and withdraws to where the arm began, so the hand travels out and back.
 */
function mimedWalls(): readonly IMotionFeatureCase[] {
  return (["left", "right"] as const).map(
    (side): IMotionFeatureCase => {
      const wall = wallOf(side);
      return {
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
              transform: { position: wall, rotation: FACING_WALL },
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
            b: { type: "world", point: wall },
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
      };
    },
  );
}

/** The wall point, shoulder-aligned in front of the acting arm. */
function wallOf(side: AutoMovieHumanSide): IAutoMovieVector3 {
  return { x: side === "left" ? 0.18 : -0.18, y: 1.42, z: 0.34 };
}

/** Palm flat forward against a vertical wall (+Y = +Z) with fingers pointing up (+Z = +Y, +X = -X). */
const FACING_WALL = AutoMovieGeometryTransform.facing(
  { x: 0, y: 0, z: 0 },
  { x: 0, y: 0, z: 1 },
  { x: -1, y: 0, z: 0 },
).rotation;
