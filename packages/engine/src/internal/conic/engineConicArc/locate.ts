import type { IAutoMovieConicArc, IAutoMovieConicArcField, IAutoMoviePolarSector } from "@automovie/interface";
import { AutoMovieEngineConicArcField } from "../../../geometry/AutoMovieEngineConicArcField";
import { AutoMovieEngineConicFieldJet } from "../../../geometry/AutoMovieEngineConicFieldJet";

import { guide } from "./guide";
import { interiorGuide } from "./interiorGuide";
import { inverse } from "./inverse";
import type { Inverse } from "./types/Inverse";

/** Locate the ray of a phase once, for both numeric and source readers. */
export function locate(
  a: number,
  b: number,
  r: number,
  phi: number,
): IAutoMovieConicArc.IRay | null {
  const selected: Inverse | null = inverse(a, b, r, phi);
  if (selected === null) return null;
  const { t, reverse, first, second, scale, x, y, w }: Inverse = selected;
  const normalized: IAutoMovieConicArcField.IGeometry<number> =
    AutoMovieEngineConicArcField.evaluate(
      AutoMovieEngineConicFieldJet.NUMBER,
      x,
      y,
      w,
      t,
    );
  const guideValue: IAutoMoviePolarSector.IGuide =
    t === 0
      ? guide(first, second, r, t)
      : interiorGuide(x, y, w, t, 0, scale, normalized.point);
  const geometry: IAutoMovieConicArcField.IGeometry<number> =
    AutoMovieEngineConicArcField.orient(
      AutoMovieEngineConicFieldJet.NUMBER,
      {
        point: [normalized.point[0] * scale, normalized.point[1] * scale],
        tangent: normalized.tangent,
      },
      reverse,
    );
  const u: number = 1 - t;
  const denominator: number = u * u + 2 * w * t * u + t * t;
  const v: number = Math.hypot(x * t * (u + w * t), y * u * (t + w * u));
  const logCurvature: number =
    Math.log(x) +
    Math.log(y) +
    Math.log(w) +
    3 * Math.log(denominator) -
    Math.log(2) -
    3 * Math.log(v) -
    Math.log(scale);
  const radial: IAutoMoviePolarSector.Jet = [
    guideValue.value,
    reverse ? -guideValue.slope : guideValue.slope,
    guideValue.curvature,
  ];
  return {
    ...geometry,
    radial,
    logCurvature,
    native: t,
    clock: null,
    position: t === 0 ? "first" : "interior",
    reverse,
  };
}
