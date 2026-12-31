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
 * World velocity of the matter represented by a resolved frame at `point`, metres per second.
 *
 * A loose frame moves with its nearest loose point; a fixed, offset or aimed frame moves with
 * its rigid link; a projected frame moves with the link carrying its nearest solid; a weighted
 * frame moves as the weighted mean; a world or held frame is stationary. Returns `null` when a
 * body is absent, lacks rates or represents non-matter (mass, delayed or base frames).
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
    if (!speeds) return null;
    const nearest: ReturnType<typeof nearestLoosePoint> = nearestLoosePoint(
      body.loose[part],
      point,
    );
    return nearest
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
      const nearest: ReturnType<ReturnType<typeof nearestSolid>> = search(
        motion.bodies[number]!.rig,
      )(body, point);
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
