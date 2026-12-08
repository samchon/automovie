import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanWater,
  IAutoMovieResolveHydrodynamicForce,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { ZERO } from "../../reference-frames/ZERO";
import type { ISegment } from "./ISegment";
import { prepareFinDrag } from "./prepareFinDrag";
import { prepareSegments } from "./prepareSegments";

/** Bind segment geometry and the fins before reading a pose and velocity. */
export function prepareSum(
  body: IAutoMovieMotionHumanBody,
  water: IAutoMovieMotionHumanWater,
): (
  bones: IAutoMovieResolvedBones,
  velocity: IAutoMovieVector3,
) => IAutoMovieMotionHumanWater.ISum {
  const segments: readonly ISegment[] = prepareSegments(body, water);
  const volume: number = segments.reduce(
    (sum: number, segment: ISegment): number => sum + segment.volume,
    0,
  );
  const finDrag: ReturnType<typeof prepareFinDrag> = prepareFinDrag(water);
  return (
    bones: IAutoMovieResolvedBones,
    velocity: IAutoMovieVector3,
  ): IAutoMovieMotionHumanWater.ISum => {
    let lift: number = 0;
    let drag: IAutoMovieVector3 = { ...ZERO };
    let submerged: number = 0;
    for (const segment of segments) {
      const force: IAutoMovieResolveHydrodynamicForce.IForce =
        segment.resolve({ centre: segment.centreAt(bones), velocity });
      lift += force.buoyancy.y;
      drag = AutoMovieEngineVector3.add(drag, force.drag);
      submerged += force.submerged;
    }
    return {
      buoyancy: { x: 0, y: lift, z: 0 },
      drag: AutoMovieEngineVector3.add(drag, finDrag(bones, velocity)),
      submerged,
      volume,
    };
  };
}
