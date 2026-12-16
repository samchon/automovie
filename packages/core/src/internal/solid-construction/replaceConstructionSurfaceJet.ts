import type { IAutoMovieSolidSurface } from "@automovie/interface";

/** Preserve the original point capability while applying a split's corrected jet. */
export function replaceConstructionSurfaceJet(
  surface: IAutoMovieSolidSurface,
  jet: IAutoMovieSolidSurface["jet"],
): IAutoMovieSolidSurface {
  const result: IAutoMovieSolidSurface = { ...surface, jet };
  // Spread has already read any own enumerable getter. Class methods and
  // non-enumerable readers still belong to the original receiver.
  const point: IAutoMovieSolidSurface["point"] =
    Object.hasOwn(result, "point") ? result.point : surface.point;
  if (point !== undefined)
    result.point = (u, v) => {
      const sample: ReturnType<typeof jet> = jet(u, v);
      return sample.success ? { ...sample, value: sample.value.p } : sample;
    };
  return result;
}
