import type { IAutoMovieStagingCompilation } from "@automovie/interface";

import { SLIDING_COMPILATION } from "./SLIDING_COMPILATION";

/** The sliding body in a motion that ends at another second. Zero is a motion without length. */
export function slidingUntil(end: number): IAutoMovieStagingCompilation {
  const interval = { start: 0, end };
  const { motion, report } = SLIDING_COMPILATION;
  return {
    motion: {
      ...motion,
      interval,
      // A curve has at least one piece, also in a motion without length.
      curves: motion.curves.map((curve) => ({ ...curve, times: Float64Array.of(0, end === 0 ? 1 : end) })),
      bodies: motion.bodies.map((body) => ({
        ...body,
        exists: [interval],
        placements: body.placements.map((placement) => ({ ...placement, interval })),
      })),
      orders: motion.orders.map((order) => ({ ...order, interval })),
    },
    report,
  };
}
