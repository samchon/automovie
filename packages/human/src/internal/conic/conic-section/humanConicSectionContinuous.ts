import type {
  IAutoMovieHumanConicSection,
  IAutoMovieViewChain,
} from "@automovie/interface";

import { humanConicSectionMatchShoulders } from "./humanConicSectionMatchShoulders";
import { humanConicSectionOffsets } from "./humanConicSectionOffsets";
import { humanConicSectionResolve } from "./humanConicSectionResolve";

/**
 * Matches curvature at an anchor by adjusting its two adjacent shoulders.
 *
 * Choose an anchor with a listed arc on each side. The control triangles
 * hold fixed. The shoulders target their curvatures' geometric mean and
 * stay within model bounds (Farin, rational quadratic Bezier curves;
 * Pottmann, curvature continuous conic splines).
 */
export function humanConicSectionContinuous(
  values: readonly number[],
  layout: IAutoMovieHumanConicSection.ILayout,
  k: number,
): number[] {
  const chain: IAutoMovieViewChain.IInput = humanConicSectionResolve(
    values,
    layout,
  ).input;
  const matched: [number, number] = humanConicSectionMatchShoulders(
    chain,
    layout,
    k,
    1,
  );
  const previous: number = (k + chain.points.length - 1) % chain.points.length;
  const out: number[] = [...values];
  const { shoulders }: { shoulders: number } = humanConicSectionOffsets(layout);
  out[shoulders + previous] = matched[0];
  out[shoulders + k] = matched[1];
  return out;
}
