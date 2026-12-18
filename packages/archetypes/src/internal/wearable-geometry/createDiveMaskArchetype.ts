import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeDiveMask } from "../../models/props/equipment/AutoMovieArchetypeDiveMask";
import { DIVE_MASK_BANDS } from "./DIVE_MASK_BANDS";
import { DIVE_MASK_UNITS } from "./DIVE_MASK_UNITS";

/** A diving mask over the eyes and nose, its lens on the origin. */
export function createDiveMaskArchetype(
  params: AutoMovieArchetypeDiveMask.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeDiveMask.Affordance,
  AutoMovieArchetypeDiveMask.Dimension
> {
  const dimensions =
    AutoMovieCoreModelCompiler.draw<AutoMovieArchetypeDiveMask.Dimension>({
      family: "diveMask",
      units: DIVE_MASK_UNITS,
      seed,
      fixed: params,
      bands: DIVE_MASK_BANDS,
    });
  if (!dimensions.success) return dimensions;
  const { width, height, mass } = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeDiveMask.Dimension, number>
  >;
  // The strap reaches 0.02 past the lens on each side.
  const strap: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 1, powers: { width: 1 } }, { factor: 0.04 }] },
    { width },
  );
  return AutoMovieArchetype.compile({
    id: params.id,
    name: "a diving mask",
    dimensions: dimensions.value,
    parts: [
      {
        id: "lens",
        shape: { type: "box", width, height, depth: 0.03 },
        color: "#9fd3e8",
      },
      {
        id: "strap",
        shape: { type: "box", width: strap, height: 0.02, depth: 0.01 },
        color: "#1f2a36",
      },
    ],
    connections: [
      {
        parent: { part: "lens", offset: { z: -0.06 } },
        child: { part: "strap" },
      },
    ],
    sites: [
      {
        id: "wear",
        kind: "socket",
        at: {
          part: "lens",
          offset: { z: -0.02 },
          facing: { out: { x: 0, y: 0, z: -1 } },
        },
      },
      {
        id: "nose",
        kind: "socket",
        at: { part: "lens", align: { y: "min" }, offset: { z: 0.01 } },
      },
    ],
    physics: { mass, material: "rubber" },
  });
}
