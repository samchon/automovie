import type {
  IAutoMovieMotionTrajectory,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineFilmTolerance } from "../../constants/AutoMovieEngineFilmTolerance";
import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { AutoMovieEngineMotionPath } from "../AutoMovieEngineMotionPath";

/*
 * A planned trajectory's route as a path on the plan's own distances.
 */
export function motionPathFromPlan(
  plan: IAutoMovieMotionTrajectory.IPlan,
): AutoMovieEngineMotionPath.IPrepared {
  const sampleAt: (distance: number) => AutoMovieEngineMotionPath.ISample =
    prepareSample(plan);
  return {
    length: plan.length,
    closed: false,
    at: sampleAt,
    nearest: prepareNearest(sampleAt, route(plan, sampleAt)),
  };
}

/*
 * A place along the route, for the nearest read.
 */
interface IStop {
  distance: number;
  point: IAutoMovieVector3;
}

function prepareSample(
  plan: IAutoMovieMotionTrajectory.IPlan,
): (distance: number) => AutoMovieEngineMotionPath.ISample {
  return (distance: number): AutoMovieEngineMotionPath.ISample => {
    const on: number = Math.min(plan.length, Math.max(0, distance));
    const state: IAutoMovieMotionTrajectory.IState = plan.at(plan.when(on));
    const facing: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      state.placement.rotation,
      { x: 0, y: 0, z: 1 },
    );
    const tangent: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.scale(facing, state.reverse ? -1 : 1),
    );
    const past: number = distance - on;
    // Seen from above the path bends by `curvature` to the left, (z, -x) of its
    // plan direction. Along the grade the same bend is spread over a longer run
    // by the square of the pitch's cosine.
    const flat: number = Math.hypot(tangent.x, tangent.z);
    const bend: number = past === 0 && flat > 0 ? state.curvature * flat : 0;
    return {
      distance,
      point: AutoMovieEngineVector3.addScaled(
        state.placement.translation,
        tangent,
        past,
      ),
      tangent,
      rotation: AutoMovieEngineQuaternion.normalize(
        state.reverse
          ? AutoMovieEngineQuaternion.multiply(
              state.placement.rotation,
              REVERSED,
            )
          : state.placement.rotation,
      ),
      curvature: { x: tangent.z * bend, y: 0, z: -tangent.x * bend },
    };
  };
}

/*
 * The half turn about +Y from the way the entity faces to the way it goes.
 */
const REVERSED: IAutoMovieQuaternion = { x: 0, y: 1, z: 0, w: 0 };

/*
 * The route's knots, halved between until the quarters lie on the chord
 * within the position refinement, which an inflection at the middle cannot
 * pass.
 */
function route(
  plan: IAutoMovieMotionTrajectory.IPlan,
  sampleAt: (distance: number) => AutoMovieEngineMotionPath.ISample,
): IStop[] {
  const distances: number[] = [
    0,
    ...plan.knots.map((time: number): number => plan.at(time).distance),
    plan.length,
  ]
    .sort((a: number, b: number): number => a - b)
    .filter(
      (distance, index, sorted): boolean =>
        index === 0 || distance !== sorted[index - 1],
    );
  const stopAt: (distance: number) => IStop = prepareStop(sampleAt);
  const refine: (from: IStop, to: IStop) => IStop[] = prepareRefine(stopAt);
  const stops: IStop[] = [stopAt(distances[0]!)];
  for (let i: number = 1; i < distances.length; ++i)
    stops.push(...refine(stops[stops.length - 1]!, stopAt(distances[i]!)));
  return stops;
}

function prepareRefine(
  stopAt: (distance: number) => IStop,
): (from: IStop, to: IStop) => IStop[] {
  const refine = (from: IStop, to: IStop): IStop[] => {
    const middle: IStop = stopAt((from.distance + to.distance) / 2);
    const gap: (point: IAutoMovieVector3) => number =
      AutoMovieEngineMath.preparePointSegmentDistance(from.point, to.point);
    const off: boolean = [0.25, 0.5, 0.75].some(
      (ratio: number): boolean =>
        gap(
          stopAt(from.distance + ratio * (to.distance - from.distance)).point,
        ) > AutoMovieEngineFilmTolerance.REFINEMENT,
    );
    return off
      ? [...refine(from, middle), ...refine(middle, to)]
      : [middle, to];
  };
  return refine;
}

function prepareStop(
  sampleAt: (distance: number) => AutoMovieEngineMotionPath.ISample,
): (distance: number) => IStop {
  return (distance: number): IStop => ({
    distance,
    point: sampleAt(distance).point,
  });
}

/*
 * A straight piece of the route between two stops.
 */
interface IPiece {
  from: IStop;
  to: IStop;
  step: IAutoMovieVector3;
  square: number;
}

function prepareNearest(
  sampleAt: (distance: number) => AutoMovieEngineMotionPath.ISample,
  stops: readonly IStop[],
): (point: IAutoMovieVector3) => AutoMovieEngineMotionPath.INearest {
  const pieces: readonly IPiece[] = stops
    .slice(1)
    .map((to: IStop, i: number): IPiece => {
      const from: IStop = stops[i]!;
      const step: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        to.point,
        from.point,
      );
      return { from, to, step, square: AutoMovieEngineVector3.dot(step, step) };
    });
  return (point: IAutoMovieVector3): AutoMovieEngineMotionPath.INearest => {
    let best: number = Infinity;
    let distance: number = 0;
    for (const { from, to, step, square } of pieces) {
      const along: number =
        square === 0
          ? 0
          : Math.min(
              1,
              Math.max(
                0,
                AutoMovieEngineVector3.dot(
                  AutoMovieEngineVector3.subtract(point, from.point),
                  step,
                ) / square,
              ),
            );
      const gap: number = AutoMovieEngineVector3.distance(
        point,
        AutoMovieEngineVector3.addScaled(from.point, step, along),
      );
      if (gap >= best) continue;
      best = gap;
      distance = from.distance + along * (to.distance - from.distance);
    }
    const sample: AutoMovieEngineMotionPath.ISample = sampleAt(distance);
    return {
      ...sample,
      gap: AutoMovieEngineVector3.distance(point, sample.point),
    };
  };
}
