import type { IAutoMovieHumanHeadSection } from "@automovie/interface";
import { humanHeadMathOutermost } from "../head-math/humanHeadMathOutermost";
import { humanHeadVaultGauge } from "./humanHeadVaultGauge";


/** The cranium's radius along a ray. */
export function humanHeadVaultCranial(
  section: IAutoMovieHumanHeadSection,
  ox: number,
  theta: number,
): number {
  const c: number = Math.cos(theta);
  const n: number = Math.sin(theta);
  const reach: number =
    2 * (Math.max(section.crown, section.front) - section.back) +
    2 * Math.max(section.width, section.face);
  return humanHeadMathOutermost(
    (r: number): number => humanHeadVaultGauge(section, ox + r * c, r * n),
    reach,
  );
}
