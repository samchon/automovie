import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";


/** Preserve the original point capability while applying a split's corrected jets. */
export function replaceConstructionSurfaceJet(
  surface: IAutoMovieSolidSurface,
  jet: IAutoMovieSolidSurface["jet"],
  jet1?: IAutoMovieSolidSurface["jet1"],
): IAutoMovieSolidSurface {
  const result: IAutoMovieSolidSurface = { ...surface, jet, jet1 };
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
