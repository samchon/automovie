import type { IAutoMovieGarmentLimit } from "@automovie/interface";

/**
 * The teeth of a zip or a fly, each a share of the way up its seam.
 *
 * @param path The public field that lists them.
 * @param between Both ends of that seam, in words.
 */
export function teethLimits(
  path: string,
  teeth: readonly number[] | undefined,
  between: string,
): readonly IAutoMovieGarmentLimit[] {
  if (teeth === undefined) return [];
  return [
    {
      path,
      value: teeth.length,
      minimum: 1,
      reason: "a fastening needs at least one station",
    },
    ...teeth.map((share, i, all) => ({
      path: `${path}[${i}]`,
      value: share,
      above: all[i - 1] ?? 0,
      below: 1,
      reason: `each tooth lies above the last, between ${between}`,
    })),
  ];
}
