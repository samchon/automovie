import type { HumanDistalSketch } from "./HumanDistalSketch";
import type { IHumanDistalSection } from "./IHumanDistalSection";

/** Resolve signed contacts to the original hundredth-millimetre tape. */
export function humanDistalCalipers<Site>(row: HumanDistalSketch<Site>): Omit<IHumanDistalSection, "stationMm"> {
  // Work in the fitted tape's hundredths of a millimetre. Half-division
  // centres then recover the signed contacts exactly after conversion.
  const point = ([u, v]: HumanDistalSketch<Site>[1]): HumanDistalSketch<Site>[1] => [Math.round(100 * u), Math.round(100 * v)];
  const [, dorsal, plus, plantar, minus, shoulders, medians] = row;
  const front = point(dorsal);
  const positive = point(plus);
  const back = point(plantar);
  const negative = point(minus);
  const u = (front[0] + back[0]) / 2;
  const v = (positive[1] + negative[1]) / 2;
  return {
    depth: front[0] - back[0],
    breadth: positive[1] - negative[1],
    centre: [u, v],
    contour: {
      contacts: [front[1] - v, positive[0] - u, back[1] - v, negative[0] - u],
      shoulders,
      medians,
    },
  };
}
