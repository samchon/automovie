import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import type { IHumanDistalSection } from "./IHumanDistalSection";
import { buildHumanDistalWall } from "./buildHumanDistalWall";

/**
 * Infer whether the four measured outlines can taper independently.
 *
 * For a strictly concave squared reach ending at zero, its tangent at the
 * last measured station must still be positive at the pole. With reach r,
 * terminal secant slope s and cap height H, that requires r + 2 H s > 0.
 * Use the last two calipers as a slope estimate. An outline that exhausts
 * this budget shares the other guides' taper to avoid a pointed corner.
 * This estimates cap shape before the dome solver sets its blend station.
 */
export function buildHumanDigitWall(
  sections: readonly IHumanDistalSection[],
  poleMm: number,
  divisionsPerMm: number = 1,
): Pick<IAutoMovieHumanConicLoft.IFamily, "layout" | "knots" | "values" | "tips"> {
  const wall: Pick<IAutoMovieHumanConicLoft.IFamily, "layout" | "knots" | "values"> =
    buildHumanDistalWall(sections, divisionsPerMm);
  const from: number = wall.knots.at(-1)!;
  const span: number = from - wall.knots.at(-2)!;
  const height: number = poleMm - from;
  if (!Number.isFinite(height) || height <= 0)
    throw new Error("digit pole must be finite and beyond the last caliper");
  const stride: number = wall.layout.anchors.length === 4 ? 2 : 3;
  for (let q: number = 0; q < 4; ++q) {
    const reach: number[] = wall.values[stride * q + (q % 2)]!;
    const r: number = Math.abs(reach.at(-1)!);
    const loss: number = Math.abs(reach.at(-2)!) - r;
    if (loss > 0 && loss / r >= 0.5 * (span / height))
      return { ...wall, tips: [null, { from, tip: poleMm }] };
  }
  return { ...wall, tips: [null, { from, tip: poleMm, own: true }] };
}
