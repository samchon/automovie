import { AutoMovieEngineViewOutline, AutoMovieEngineViewOutlineRead } from "@automovie/engine";
import type { IAutoMovieHumanArmBreadth, IAutoMovieHumanSectionSource, IAutoMovieViewOutline } from "@automovie/interface";
import { AutoMovieHumanSiteControls } from "../../../generation/AutoMovieHumanSiteControls";

import { fail } from "./fail";

export function maximum(
  input: IAutoMovieHumanSectionSource,
  side: "left" | "right",
  domain: IAutoMovieHumanArmBreadth.Domain,
): IAutoMovieHumanArmBreadth.IMaximumResult {
  const quarter: 1 | 3 = side === "left" ? 3 : 1;
  const sign: 1 | -1 = side === "left" ? -1 : 1;
  const pole: IAutoMovieHumanSectionSource["pole"] = input.pole;
  const ends: IAutoMovieViewOutline.IEnds =
    pole === undefined
      ? {}
      : pole.end === "both"
        ? { bottom: pole.bottom, top: pole.top }
        : pole.end === "bottom"
          ? { bottom: pole.station }
          : { top: pole.station };
  const curveResult: IAutoMovieViewOutline.IResult =
    AutoMovieEngineViewOutline.create(
      AutoMovieHumanSiteControls.outline(input, quarter),
      ends,
    );
  if (!curveResult.success) return fail(curveResult.detail);
  const curve: IAutoMovieViewOutline.IOutline = curveResult.value;
  if (
    domain[0] < curve.domain[0] ||
    domain[1] > curve.domain[1] ||
    domain[1] <= domain[0]
  )
    return fail("Deltoid source domain lies outside its original curve");
  const stations: number[] = [
    domain[0],
    domain[1],
    ...curve.knots.map(
      (k: (typeof curve.knots)[number]): number => k.station,
    ),
    ...AutoMovieEngineViewOutline.criticalStations(curve),
  ].filter((s: number): boolean => s >= domain[0] && s <= domain[1]);
  // The domain's ends lead the stations, so the first reading replaces both.
  let radius: number = -Infinity;
  let station: number = domain[0];
  for (const s of stations) {
    const sample: ReturnType<typeof AutoMovieEngineViewOutlineRead.value> =
      AutoMovieEngineViewOutlineRead.value(curve, s);
    if (!sample.success)
      return fail(`Deltoid source support at ${s}: ${sample.reason}`);
    const value: number = sample.value;
    if (sign * value > radius) {
      radius = sign * value;
      station = s;
    }
  }
  return { success: true, value: { radius, station } };
}
