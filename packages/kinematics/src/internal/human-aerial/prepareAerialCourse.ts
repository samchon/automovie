import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieProjectileState } from "@automovie/interface";
import { AutoMoviePhysicsPhysicalAirOperations as Air } from "@automovie/physics";

import { prepareArc } from "../projectile-flight/prepareArc";
import type { IAerialClock } from "./IAerialClock";

/**
 * Prepare the free course of a body from its release, by seconds since then.
 *
 * @returns The reader, or null when the course cannot be represented.
 */
export function prepareAerialCourse({
  origin,
  launch,
  gravity,
  seconds,
  air,
}: Pick<IAerialClock, "origin" | "launch" | "gravity" | "seconds" | "air">):
  ((second: number) => IAutoMovieProjectileState) | null {
  if (!air) return prepareArc({
    origin, velocity: launch, gravity: { x: 0, y: -gravity, z: 0 }, scope: { start: 0, end: seconds },
  })?.at ?? null;
  const descent = Air.prepareAirDescent({ ...air, velocity: launch });
  if (!descent.success) return null;
  return (second) => {
    const { position, velocity } = descent.value.at(second);
    return { position: V.add(origin, position), velocity };
  };
}
