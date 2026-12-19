import { AutoMovieCoreModelCompiler } from "@automovie/core";

import type { IArchetypeErrorInput } from "../seeded-parameters/IArchetypeErrorInput";

/** The finding on a kit's gap below zero, or none. */
export function refuseFurnishingGap(
  axis: string,
  gap: number,
): Omit<IArchetypeErrorInput, "archetype">[] {
  return AutoMovieCoreModelCompiler.fits(gap, { minimum: 0 })
    ? []
    : [
        {
          kind: "parameter",
          axis,
          value: gap,
          feasible: { kind: "range", minimum: 0, maximum: null, unit: "m" },
          reason: `${axis} needs a nonnegative distance: ${gap}`,
          fix: "Give the gap in nonnegative metres.",
        },
      ];
}
