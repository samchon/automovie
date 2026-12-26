import type {
  IAutoMovieStagedBody,
  IAutoMovieStagedCurve,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import { standCurve } from "../curve-writing/standCurve";
import { firstExistence } from "../frame-reading/firstExistence";

/**
 * Give the motion in which a frame that stays from a second is read.
 *
 * The bodies that begin at that second stand as they are stated to start, and all others move as they do.
 */
export function motionFromStart(
  motion: IAutoMovieStagedMotion,
  second: number,
): IAutoMovieStagedMotion {
  const firstOf = firstExistence(motion);
  const stands = (body: number): boolean => motion.bodies[body]!.start !== undefined && firstOf(body) === second;
  if (!motion.bodies.some((_, body) => stands(body))) return motion;
  const curves: IAutoMovieStagedCurve[] = [...motion.curves];
  const bodies: readonly IAutoMovieStagedBody[] = motion.bodies.map((body, number) => {
    if (!stands(number)) return body;
    const { root: { position, rotation }, values } = body.start!;
    const still = Float64Array.from(body.still, (own, coordinate) => values[coordinate] ?? own);
    return {
      ...body,
      coordinates: new Int32Array(still.length).fill(-1),
      still,
      placements: body.placements.map(({ interval }) => ({
        type: "free",
        interval,
        place: curves.push(standCurve("place", [position.x, position.y, position.z], interval)) - 1,
        attitude: curves.push(standCurve("attitude", [rotation.x, rotation.y, rotation.z, rotation.w], interval)) - 1,
      })),
    };
  });
  return { ...motion, curves, bodies };
}
