import { AutoMovieGeometrySolidVector as Vector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHairCranium } from "../hair-surface/IHumanHairCranium";
import type { IHumanHairFlow } from "./IHumanHairFlow";

/**
 * Share of a cut's longest length at one root.
 *
 * Ported from `L_base` of `generate_procedural_groom`
 * (src/charbaby/hair/procedural_corpus.py at 047e164d, MIT, Copyright (c) 2026
 * charbaby contributors) without its random jitter: one weight grows toward the
 * crown and one toward the back, each scaling the length at the sides. The
 * source gives the length at the sides and this package the longest one, the
 * crown's, so the law is divided by the crown's multiple.
 *
 * @param cranium Head whose half widths normalize the root.
 * @param flow Styled multiples, the top's at least one and the back's at most.
 * @param position Root on the skin, figure metres.
 */
export function shareHumanHairLength(
  cranium: Pick<IHumanHairCranium, "breadth" | "centre" | "depth" | "height">,
  flow: Pick<IHumanHairFlow, "back" | "top">,
  position: AutoMovieVector3Tuple,
): number {
  const [x, y, z]: AutoMovieVector3Tuple = Vector.sub(position, cranium.centre);
  const sphere: AutoMovieVector3Tuple | null =
    Vector.unit([-z / cranium.breadth, -x / cranium.depth, y / cranium.height]);
  if (sphere === null)
    throw new Error("A hair root lies at the head's centre.");
  const crown: number = clamp((sphere[2] - 0.35) / 0.6);
  const back: number = clamp((sphere[1] - 0.15) / 0.7);
  return (1 + (flow.top - 1) * crown) * (1 + (flow.back - 1) * back) / flow.top;
}

function clamp(value: number): number {
  return Math.min(1, Math.max(0, value));
}
