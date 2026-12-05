import type { IAutoMovieConicArcField, IAutoMoviePolarSector } from "@automovie/interface";
import { AutoMovieEngineConicArcField } from "../../../geometry/AutoMovieEngineConicArcField";
import { AutoMovieEngineConicFieldJet } from "../../../geometry/AutoMovieEngineConicFieldJet";

import { interiorGuide } from "./interiorGuide";

/**
 * Read the conic point at a native parameter as a polar guide.
 *
 * The guide carries two analytic angle derivatives.
 */
export function guide(
  a: number,
  b: number,
  r: number,
  t: number,
  start: number = 0,
): IAutoMoviePolarSector.IGuide {
  const scale: number = Math.max(a, b);
  const A: number = a / scale;
  const B: number = b / scale;
  const w: number = AutoMovieEngineConicArcField.weight(
    AutoMovieEngineConicFieldJet.NUMBER,
    r,
  );
  if (t === 0)
    return {
      angle: start,
      value: a,
      slope: 0,
      curvature: (A - (A * A * A) / (2 * w * w * B * B)) * scale,
    };
  if (t === 1)
    return {
      angle: start + Math.PI / 2,
      value: b,
      slope: 0,
      curvature: (B - (B * B * B) / (2 * w * w * A * A)) * scale,
    };
  const geometry: IAutoMovieConicArcField.IGeometry<number> =
    AutoMovieEngineConicArcField.evaluate(
      AutoMovieEngineConicFieldJet.NUMBER,
      A,
      B,
      w,
      t,
    );
  return interiorGuide(A, B, w, t, start, scale, geometry.point);
}
