import type { IAutoMovieModelOption } from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";

/**
 * The barrel's two radii: its section keeps the proportion of `torsoAcross` to
 * `torsoAlong` and measures `girth` once round.
 */
export function barrelLaws(): Required<IAutoMovieModelOption>["laws"] {
  const along = {
    operator: "/",
    left: {
      operator: "*",
      left: { dimension: "barrelWidthRadius" },
      right: { dimension: "torsoAlong" },
    },
    right: { dimension: "torsoAcross" },
  } as const;
  return {
    barrelWidthRadius: {
      type: "solve",
      measure: {
        outline: [
          {
            center: { x: 0, y: 0 },
            radii: { x: { dimension: "barrelWidthRadius" }, y: along },
            from: 0,
            to: 360,
          },
        ],
      },
      value: { dimension: "girth" },
      // No ellipse is shorter than four times one of its semi-axes.
      minimum: 0,
      maximum: scaled(1 / 4, { dimension: "girth" }),
    },
    barrelDepthRadius: along,
  };
}
