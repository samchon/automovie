import {
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieStagedEvent,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSample,
  IAutoMovieStagedSampleBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { linkFrame } from "./linkFrame";
import { sideVelocity } from "./sideVelocity";

/**
 * Where a contact happens and how fast its two sides close there.
 *
 * An impact states its speed. For any other touch it is the difference of the
 * velocities that what carries each side has at the point, so what is set down gently has a
 * speed of zero and what lands has more.
 *
 * @param sample The bodies at the second of the event, read from the left with
 *   their rates, because the speed before the touch is asked.
 * @returns Null when the event has no place, or a side that no link carries and
 *   that states no speed.
 */
export function contactPlace(
  motion: Pick<IAutoMovieStagedMotion, "relations">,
  sample: Pick<IAutoMovieStagedSample, "bodies">,
  event: IAutoMovieStagedEvent,
): { readonly point: IAutoMovieVector3; readonly speed: number } | null {
  const sides: readonly IAutoMovieResolvedFrame[] =
    event.relation === -1
      ? []
      : [
          motion.relations[event.relation]!.a,
          motion.relations[event.relation]!.b,
        ];
  function locate(
    side: IAutoMovieResolvedFrame | undefined,
  ): IAutoMovieVector3 | null {
    if (side?.type !== "fixed") return null;
    if (side.body === -1) return side.transform.position;
    const body: IAutoMovieStagedSampleBody = sample.bodies[side.body]!;
    return body.type === "present" ? AutoMovieGeometryRigidTransform.prepareCompose(
      linkFrame(body, side.link),
    )(side.transform).position : null;
  }
  const point: IAutoMovieVector3 | null = event.point ?? locate(sides[0]);
  if (!point) return null;
  if (event.speed !== null) return { point, speed: event.speed };
  const velocities: IAutoMovieVector3[] = [];
  for (const side of sides) {
    const velocity: IAutoMovieVector3 | null = sideVelocity(
      sample,
      side,
      point,
    );
    if (!velocity) return null;
    velocities.push(velocity);
  }
  return velocities.length === 2
    ? {
        point,
        speed: AutoMovieGeometryVector3.distance(velocities[0]!, velocities[1]!),
      }
    : null;
}
