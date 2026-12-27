import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSample,
  IAutoMovieStagedSampleBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { nearestLoosePoint } from "./nearestLoosePoint";
import { nearestSolid } from "./nearestSolid";
import { pointVelocity } from "./pointVelocity";

/**
 * Velocity at a point of the matter that one side of a relation is, metres per second.
 *
 * A frame on a loose part moves with the point of that part that lies nearest. A frame
 * that is placed in another one or aimed from it moves with the link of that one, and one
 * that is laid onto a surface with the link whose solid lies nearest. A frame between
 * several moves as their weighted mean, and one that is read at another instant stands
 * still, as the world does.
 *
 * @param motion The bodies with their rigs.
 * @param sample The bodies with their rates.
 * @param search How the nearest solid is found, where a caller asks for many touches.
 * @returns Null when a body is absent, and for a side that is no matter but a place that
 *   is reckoned: a centre of mass, a place where a body was some seconds ago and one
 *   where its base alone would have it. Nothing can be struck there.
 */
export function sideVelocity(
  motion: Pick<IAutoMovieStagedMotion, "bodies">,
  sample: Pick<IAutoMovieStagedSample, "bodies">,
  side: IAutoMovieResolvedFrame,
  point: IAutoMovieVector3,
  search: typeof nearestSolid = nearestSolid,
): IAutoMovieVector3 | null {
  if (side.type === "loose") {
    const body: IAutoMovieStagedSampleBody = sample.bodies[side.body]!;
    if (body.type === "absent") return null;
    const part: number = motion.bodies[side.body]!.rig.sites[side.site]!.loose;
    const speeds: Float32Array | undefined = body.looseSpeeds?.[part];
    const nearest: ReturnType<typeof nearestLoosePoint> = nearestLoosePoint(
      body.loose[part],
      point,
    );
    return speeds && nearest
      ? {
          x: speeds[3 * nearest.index]!,
          y: speeds[3 * nearest.index + 1]!,
          z: speeds[3 * nearest.index + 2]!,
        }
      : null;
  }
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
    return sideVelocity(motion, sample, of[0]!, point, search);
  if (rule.type === "projected") {
    let least: number = Infinity;
    let velocity: IAutoMovieVector3 | null = null;
    for (const number of side.bodies) {
      const body: IAutoMovieStagedSampleBody = sample.bodies[number]!;
      if (body.type === "absent") continue;
      const nearest: ReturnType<ReturnType<typeof nearestSolid>> = search(motion.bodies[number]!.rig)(
        body,
        point,
      );
      if (!nearest || nearest.distance >= least) continue;
      least = nearest.distance;
      velocity = pointVelocity(body, nearest.link, point);
    }
    return velocity;
  }
  if (rule.type !== "between") return null;
  const total: number = rule.members.reduce(
    (sum, { weight }): number => sum + weight,
    0,
  );
  let mean: IAutoMovieVector3 = AutoMovieGeometryVector3.create();
  for (const [i, { weight }] of rule.members.entries()) {
    const velocity: IAutoMovieVector3 | null = sideVelocity(
      motion,
      sample,
      of[i]!,
      point,
      search,
    );
    if (!velocity) return null;
    mean = AutoMovieGeometryVector3.addScaled(mean, velocity, weight / total);
  }
  return mean;
}
