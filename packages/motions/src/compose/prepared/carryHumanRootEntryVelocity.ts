import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPreparedRoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import { polynomialThroughReads } from "./polynomialThroughReads";

/* Add the engine's quintic velocity carry to the opening segment's rest
 * curve. The carry vanishes with both derivatives at the next key, preserving
 * that key and every later segment. This permits the inherited rate to point
 * away from the target while the original authored path stays intact. */
export function carryHumanRootEntryVelocity(
  track: IAutoMovieMotionHumanPreparedRoot,
  velocity: IAutoMovieVector3 | undefined,
): IAutoMovieMotionHumanPreparedRoot {
  if (
    velocity === undefined ||
    (velocity.x === 0 && velocity.y === 0 && velocity.z === 0)
  )
    return track;
  const { times, degree, coefficients } = track.position;
  const span: number = times[1]! - times[0]!;
  const rate: (t: number) => number =
    AutoMovieEngineMotionSampling.prepareCarriedRate(span);
  const carry: readonly number[] = polynomialThroughReads(
    Array.from({ length: 6 }, (_, sample) => rate((sample * span) / 5)),
    span,
  );
  const updated: number[] = [];
  for (let segment: number = 0; segment < times.length - 1; ++segment)
    for (const [axis, speed] of [velocity.x, velocity.y, velocity.z].entries()) {
      const first: number = (segment * 3 + axis) * (degree + 1);
      for (let power: number = 0; power <= 5; ++power)
        updated.push(
          (power <= degree ? coefficients[first + power]! : 0) +
            (segment === 0 ? speed * carry[power]! : 0),
        );
    }
  return {
    ...track,
    position: { ...track.position, degree: 5, coefficients: updated },
  };
}
