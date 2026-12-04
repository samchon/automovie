import type { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import type { IParams, Dimension } from "../createScenicContainer";

import { draw } from "./draw";
import { pod } from "./pod";

/**
 * Replay the scenic cargo pod with its cap stacking footprint.
 */
export function scenicPod(
  params: Omit<IParams, "kind">,
  seed?: number,
): AutoMovieArchetype<"top", Dimension> {
  const { builder, dimensions }: ReturnType<typeof draw<"top">> = draw<"top">(
    "cargoPod",
    params,
    seed,
  );
  const {
    width,
    depth,
    height,
    mass,
  }: Record<Dimension, number> = dimensions;
  pod(builder, width, depth, height);
  return builder.build(mass);
}
