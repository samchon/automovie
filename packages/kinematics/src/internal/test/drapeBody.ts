import type { IAutoMovieStagedLoose, IAutoMovieStagedMotion, IAutoMovieVector3 } from "@automovie/interface";

/**
 * A motion in which every loose part of one body follows a stated movement of its points,
 * in one block for each part.
 *
 * @param number Number of the body.
 * @param follow Place and speed of a point by its place at rest and the second.
 * @param link The link in whose axes `follow` answers, -1 for the world.
 */
export function drapeBody(
  motion: IAutoMovieStagedMotion,
  number: number,
  follow: (rest: IAutoMovieVector3, second: number) => { readonly place: IAutoMovieVector3; readonly speed: IAutoMovieVector3 },
  link: number = -1,
  step: number = 0.25,
): IAutoMovieStagedMotion {
  const { interval } = motion;
  const steps: number = Math.round((interval.end - interval.start) / step) + 1;
  return {
    ...motion,
    bodies: motion.bodies.map((body, index) => {
      if (index !== number) return body;
      const loose: readonly IAutoMovieStagedLoose[] = (body.rig.rig.loose ?? []).flatMap((matter, part) => {
        if (matter.type === "joints") return [];
        const points: number = matter.rest.length / 3;
        const states = Array.from({ length: steps * points }, (_, at) => {
          const [x, y, z] = matter.rest.subarray(3 * (at % points));
          return follow({ x: x!, y: y!, z: z! }, interval.start + step * Math.floor(at / points));
        });
        return [{
          part, interval, step, points, link, error: 0, depth: null,
          places: Float32Array.from(states.flatMap(({ place: { x, y, z } }) => [x, y, z])),
          speeds: Float32Array.from(states.flatMap(({ speed: { x, y, z } }) => [x, y, z])),
        }];
      });
      return { ...body, loose };
    }),
  };
}
