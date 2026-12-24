import type { IAutoMovieStagedBody, IAutoMovieStagingCompilation } from "@automovie/interface";

import { SLIDING_COMPILATION } from "./SLIDING_COMPILATION";

/**
 * The sliding body with a cord of three points that is cut in its middle at 1 s, and with
 * a way of half a metre that comes twice. No compiler made it.
 *
 * @param origin The point of the whole cord from which the last point behind the cut comes.
 */
export function createCutCordCompilation(origin: number = 2): IAutoMovieStagingCompilation {
  const { motion, report } = SLIDING_COMPILATION;
  const body: IAutoMovieStagedBody = motion.bodies[0]!;
  // The cut makes two points of the middle one.
  const from: readonly number[] = [0, 1, 1, origin];
  return {
    report,
    motion: {
      ...motion,
      curves: motion.curves.map((curve) => curve.kind !== "place" ? curve : {
        ...curve,
        times: Float64Array.of(0, 1),
        coefficients: Float64Array.of(0, 0.5, 0, 0, 0, 0, 0, 0, 1 / 3, 0, 0, 0),
        repeats: { count: 2, rise: Float64Array.of(0.5, 0, 0) },
      }),
      bodies: [{
        ...body,
        rig: {
          ...body.rig,
          rig: {
            ...body.rig.rig,
            materials: [{ id: "hemp", friction: 0.5 }],
            loose: [{
              type: "cord", id: "cord", rest: Float64Array.of(0, 0, 0, 0, -0.5, 0, 0, -1, 0), material: "hemp", damping: 0.1,
              fixed: [{ link: "block", points: Uint32Array.of(0) }],
              closed: false, radius: 0.01, density: 0.08, stretch: null, bend: 0, twist: 0,
            }],
          },
        },
        loose: [
          {
            part: 0, interval: { start: 0, end: 1 }, step: 0.5, points: 3, link: 0,
            places: Float32Array.from({ length: 27 }, (_, i) => i % 3 === 1 ? -0.5 * Math.floor((i % 9) / 3) : 0),
            speeds: new Float32Array(27), error: 1e-6, depth: null,
          },
          {
            part: 0, interval: { start: 1, end: 2 }, step: 1, points: 4, link: -1,
            from: {
              points: Uint32Array.from(from.flatMap((point) => [point, point, point])),
              weights: Float64Array.from({ length: 12 }, (_, i) => i % 3 === 0 ? 1 : 0),
            },
            cells: Uint32Array.of(0, 1, 2, 3),
            places: Float32Array.from({ length: 24 }, (_, i) => i / 7), speeds: Float32Array.from({ length: 24 }, (_, i) => -i / 3),
            error: 1e-4, depth: 0,
          },
        ],
      }],
    },
  };
}
