import {
  AutoMovieCoreGravity,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieGeometry,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { AutoMovieArchetypeConvexCell } from "../../core/AutoMovieArchetypeConvexCell";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";
import { prepareQuadrupedRestFloor } from "../quadruped-footing/prepareQuadrupedRestFloor";
import { EQUINE_OBSTACLE_STEP } from "./EQUINE_OBSTACLE_STEP";
import type { IEquineObstacleObstacle } from "./IEquineObstacleObstacle";
import type { IEquineObstacleSample } from "./IEquineObstacleSample";

const TURN_X: (degrees: number) => IAutoMovieQuaternion =
  AutoMovieCoreQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 });
const PROBE_FRAMES: readonly IAutoMovieTransform[] = [
  AutoMovieCoreQuaternion.identity(),
  TURN_X(-90),
  TURN_X(90),
].map((rotation: IAutoMovieQuaternion): IAutoMovieTransform => ({
  rotation,
  translation: { x: 0, y: 0, z: 0 },
  scale: AutoMovieArchetypeFrame.UNIT,
}));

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
  const inverseRotation: IAutoMovieQuaternion = AutoMovieCoreQuaternion.inverse(
    leg.rotation,
  );
  const inverse: IAutoMovieTransform = {
    rotation: inverseRotation,
    translation: AutoMovieCoreQuaternion.rotateVector(
      inverseRotation,
      AutoMovieCoreVector3.scale(leg.translation, -1),
    ),
    scale: AutoMovieArchetypeFrame.UNIT,
  };
  // Local to this single call: reuse each fixed part's prepared floor reader across time steps.
  const floorByPart: Map<
    string,
    {
      geometry: IAutoMovieGeometry;
      cells: AutoMovieArchetypeConvexCell.Table | undefined;
      read: (transform: IAutoMovieTransform | null) => number;
    }
  > = new Map();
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
      let entry = floorByPart.get(part.id);
      if (
        entry === undefined ||
        entry.geometry !== part.geometry ||
        entry.cells !== current.cells
      ) {
        entry = {
          geometry: part.geometry,
          cells: current.cells,
          read: prepareQuadrupedRestFloor(part, current.cells),
        };
        floorByPart.set(part.id, entry);
      }
      const floor: (transform: IAutoMovieTransform | null) => number = entry.read;
      const placed: IAutoMovieTransform = AutoMovieArchetypeFrame.compose(
        frame,
        part.transform!,
      );
      const low: number = floor(placed);
      const rear: number = floor(
        AutoMovieArchetypeFrame.compose(PROBE_FRAMES[1]!, placed),
      );
      const front: number = floor(
        AutoMovieArchetypeFrame.compose(PROBE_FRAMES[2]!, placed),
      );
      for (const obstacle of obstacles) {
        const short: number = obstacle.top + clearance - low;
        if (-front > obstacle.from - start && rear < obstacle.to - start)
          extra = Math.max(
            extra,
            short / ((AutoMovieCoreGravity.STANDARD / 2) * (at - takeoff)),
          );
      }
    }
  }
  return extra !== -Infinity ? extra : 0;
}
