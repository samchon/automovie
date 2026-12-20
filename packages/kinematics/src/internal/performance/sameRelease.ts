import type {
  IAutoMovieMotionPropLaunch as Launch,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IClockFacts } from "./IClockFacts";

/** Both evaluations of the same prepared inputs must yield the very same launch. */
export function sameRelease(
  known: NonNullable<IClockFacts["releases"]>[number],
  event: Reader.IInteraction,
  launch: Launch,
): boolean {
  function same(a: Vector, b: Vector): boolean {
    return a.x === b.x && a.y === b.y && a.z === b.z;
  }
  const original = known.launch;
  return known.event.id === event.id && known.event.actionIndex === event.actionIndex &&
    known.event.actor === event.actor && known.event.filmSecond === event.filmSecond &&
    original.time === launch.time && original.prop === launch.prop &&
    same(original.point, launch.point) && same(original.velocity, launch.velocity) &&
    !!original.rotation && !!launch.rotation && original.rotation.w === launch.rotation.w &&
    same(original.rotation, launch.rotation) && !!original.sphere && !!launch.sphere &&
    original.sphere.radius === launch.sphere.radius && same(original.sphere.centre, launch.sphere.centre);
}
