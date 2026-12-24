import type { IAutoMoviePlantingFooting } from "@automovie/interface";

/**
 * Tell which statements of a footing cannot be meant. A range that is turned round is
 * still read between its two bounds.
 */
export function footingFaults(
  footing: IAutoMoviePlantingFooting,
): { field: keyof IAutoMoviePlantingFooting; value: number; reason: string }[] {
  const { dry } = footing;
  return [
    ...(["slope", "depth"] as const).flatMap((field) => {
      const range = footing[field];
      if (range === undefined) return [];
      const { least, most } = range;
      const top: number = field === "slope" ? 180 : Infinity;
      return least < 0 || most < least || most > top
        ? [{ field, value: least < 0 ? least : most, reason: `A plant's ${field} runs from a least to a most within 0 to ${top}` }]
        : [];
    }),
    ...(dry !== undefined && dry < 0
      ? [{ field: "dry" as const, value: dry, reason: "A plant stays dry from a height of 0 or more" }]
      : []),
  ];
}
