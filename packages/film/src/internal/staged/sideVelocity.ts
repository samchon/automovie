import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieStagedSample,
  IAutoMovieStagedSampleBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { pointVelocity } from "./pointVelocity";

/**
 * Velocity at a point of what carries one side of a relation, metres per second.
 *
 * A frame that is placed in another one or aimed from it moves with the link of
 * that one. A frame between several moves as their weighted mean, and one that is
 * read at another instant stands still, as the world does.
 *
 * @param sample The bodies with their rates.
 * @returns Null when a body is absent, and for a side that no link carries: a
 *   loose point, a centre of mass, a projection onto a surface and a base.
 */
export function sideVelocity(
  sample: Pick<IAutoMovieStagedSample, "bodies">, side: IAutoMovieResolvedFrame, point: IAutoMovieVector3,
): IAutoMovieVector3 | null {
  if (side.type === "loose") return null;
  if (side.type === "fixed") {
    if (side.body === -1) return AutoMovieGeometryVector3.create();
    const body: IAutoMovieStagedSampleBody = sample.bodies[side.body]!;
    return body.type === "present"
      ? pointVelocity(body, side.link, point)
      : null;
  }
  const { rule, of } = side;
  if (rule.type === "held") return AutoMovieGeometryVector3.create();
  if (rule.type === "offset" || rule.type === "aimed")
    return sideVelocity(sample, of[0]!, point);
  if (rule.type !== "between") return null;
  const total: number = rule.members.reduce(
    (sum, { weight }): number => sum + weight,
    0,
  );
  let mean: IAutoMovieVector3 = AutoMovieGeometryVector3.create();
  for (const [i, { weight }] of rule.members.entries()) {
    const velocity: IAutoMovieVector3 | null = sideVelocity(
      sample,
      of[i]!,
      point,
    );
    if (!velocity) return null;
    mean = AutoMovieGeometryVector3.addScaled(mean, velocity, weight / total);
  }
  return mean;
}
