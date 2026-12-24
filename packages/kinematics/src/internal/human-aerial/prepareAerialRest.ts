import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieProjectileState } from "@automovie/interface";
import { AutoMoviePhysicsApparatusOperations as Apparatus } from "@automovie/physics";

import type { IAerialRest } from "./IAerialRest";

/** Prepare the motion of a landed or immersed body, by seconds since its touchdown. */
export function prepareAerialRest({ touch: { position, velocity }, law }: IAerialRest): {
  /** Seconds to the stop; absent when the motion only fades out. */
  readonly stop?: number;
  /** The greatest depth and the depth at rest, metres. */
  readonly deepest: number;
  readonly depth: number;
  at(second: number): IAutoMovieProjectileState;
} {
  if (law.type === "cushion") {
    const sink = Apparatus.prepareCushionSink(
      law.frequency,
      Math.max(0, -velocity.y),
      law.gravity,
    );
    return {
      deepest: sink.deepest,
      depth: sink.rest,
      at(second) {
        const { depth, speed } = sink.at(second);
        const { seconds, share } = sink.drift(second);
        return {
          position: {
            x: position.x + velocity.x * seconds,
            y: position.y - depth,
            z: position.z + velocity.z * seconds,
          },
          velocity: { x: velocity.x * share, y: -speed, z: velocity.z * share },
        };
      },
    };
  }
  // Friction acts along the ground alone. Water stops the whole course.
  const course = law.type === "slide"
    ? { x: velocity.x, y: 0, z: velocity.z }
    : velocity;
  const speed: number = V.length(course);
  const direction = speed > 0 ? V.scale(course, 1 / speed) : course;
  const deceleration: number = law.type === "slide"
    ? law.deceleration
    : speed / law.seconds;
  const stop: number = law.type === "water"
    ? law.seconds
    : deceleration > 0
      ? speed / deceleration
      : 0;
  return {
    stop,
    deepest: 0,
    depth: 0,
    at(second) {
      const time: number = Math.min(second, stop);
      return {
        position: V.addScaled(
          position,
          direction,
          speed * time - (deceleration * time * time) / 2,
        ),
        velocity: V.scale(
          direction,
          second < stop ? speed - deceleration * second : 0,
        ),
      };
    },
  };
}
