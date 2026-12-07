import {
  AutoMovieEngineGravity,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieTransform,
} from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";
import { prepareQuadrupedRestFloor } from "../quadruped-footing/prepareQuadrupedRestFloor";
import { EQUINE_OBSTACLE_STEP } from "./EQUINE_OBSTACLE_STEP";
import type { IEquineObstacleObstacle } from "./IEquineObstacleObstacle";
import type { IEquineObstacleSample } from "./IEquineObstacleSample";

/**
 * The extra flight seconds that would lift every displayed part over every
 * obstacle by the clearance, measured on the flown ride.
 * @param plan The trajectory plan.
 * @param start Trajectory distance of the jump leg's start, metres.
 * @param obstacles The leg's obstacles.
 * @param clearance The authored clearance, metres.
 * @param takeoff Film second of final hind liftoff.
 * @param landing Film second of first fore landing.
 * @param sample The displayed parts and placement at a film second.
 * @returns The signed change of flight seconds the tightest part asks for:
 * positive where a part falls short of the clearance, negative by the
 * surplus the tightest part keeps, zero when no part passes over an
 * obstacle.
 */
export function shortfallEquineObstacle(
  plan: AutoMovieArchetypeTrajectory.IPlan,
  start: number,
  obstacles: readonly IEquineObstacleObstacle[],
  clearance: number,
  takeoff: number,
  landing: number,
  sample: (t: number) => IEquineObstacleSample,
): number {
  const leg: IAutoMovieTransform = plan.at(plan.when(start)).placement;
  const inverse: IAutoMovieTransform = {
    rotation: AutoMovieEngineQuaternion.inverse(leg.rotation),
    translation: AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(leg.rotation),
      AutoMovieEngineVector3.scale(leg.translation, -1),
    ),
    scale: AutoMovieArchetypeFrame.UNIT,
  };
  let extra: number = -Infinity;
  for (
    let at: number = takeoff + EQUINE_OBSTACLE_STEP;
    at < landing;
    at += EQUINE_OBSTACLE_STEP
  ) {
    const current: IEquineObstacleSample = sample(at);
    const frame: IAutoMovieTransform = AutoMovieArchetypeFrame.compose(
      inverse,
      current.placement,
    );
    for (const part of current.parts) {
      if (
        part.geometry.type === "primitive"
          ? part.geometry.shape.type === "plane"
          : current.cells?.get(part.id)?.geometry !== part.geometry
      )
        continue;
      const floor: (transform: IAutoMovieTransform | null) => number =
        prepareQuadrupedRestFloor(part, current.cells);
      const [low, rear, front]: readonly number[] = [
        AutoMovieEngineQuaternion.identity(),
        AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(-90),
        AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(90),
      ].map((rotation: IAutoMovieQuaternion): number =>
        floor(
          AutoMovieArchetypeFrame.compose(
            {
              rotation,
              translation: { x: 0, y: 0, z: 0 },
              scale: AutoMovieArchetypeFrame.UNIT,
            },
            AutoMovieArchetypeFrame.compose(frame, part.transform!),
          ),
        ),
      );
      for (const obstacle of obstacles) {
        const short: number = obstacle.top + clearance - low!;
        if (-front! > obstacle.from - start && rear! < obstacle.to - start)
          extra = Math.max(
            extra,
            short / ((AutoMovieEngineGravity.STANDARD / 2) * (at - takeoff)),
          );
      }
    }
  }
  return extra !== -Infinity ? extra : 0;
}
