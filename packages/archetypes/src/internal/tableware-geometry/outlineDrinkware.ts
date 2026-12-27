import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDrinkware } from "../../models/props/container/AutoMovieArchetypeDrinkware";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IDrinkwareStation } from "./IDrinkwareStation";

/**
 * Draw the meridian between the floor and the rim or neck. The catalogue uses
 * four angular intervals below the widest section and three above it. These
 * knots also define the physical hollow and the vessel's liquid capacity.
 */
export function outlineDrinkware(
  { outline, opens = 30, closes = 60 }: AutoMovieArchetypeDrinkware.IForm,
  belly: number,
  body: Length,
  floor: Length,
  radius: Length,
  end: Length,
): readonly IDrinkwareStation[] {
  const bottom = { y: 0, outer: floor };
  const top = { y: body, outer: end };
  if (outline === "straight") return [bottom, top];
  const widest = outline === "opening"
    ? top
    : { y: scaled(belly, body), outer: radius };
  const stations: IDrinkwareStation[] = [bottom];
  if (outline !== "shoulder")
    stations.push(...arc(widest, bottom, 90 - opens, 4).reverse());
  stations.push(widest);
  if (outline !== "opening") stations.push(...arc(widest, top, closes, 3), top);
  return stations;
}
type Length = IDrinkwareStation["outer"];

type Ratio = IAutoMovieModelDeclaration.IExpression<never>;

/**
 * Interior points of an ellipse from its widest station to either edge.
 * At angle a the height changes by sin(a) and the radius by 2 sin(a/2) squared,
 * each relative to the same change over the whole arc.
 */
function arc(
  widest: IDrinkwareStation,
  edge: IDrinkwareStation,
  degrees: number,
  count: number,
): IDrinkwareStation[] {
  const height = sineRatio(degrees / count, count);
  const inset = sineRatio(degrees / (2 * count), count);
  const rise = difference(edge.y, widest.y);
  const taper = difference(widest.outer, edge.outer);
  return Array.from({ length: count - 1 }, (_, i) => ({
    y: sum(widest.y, { operator: "*", left: height(i + 1), right: rise }),
    outer: difference(widest.outer, {
      operator: "*",
      left: { operator: "^", left: inset(i + 1), right: 2 },
      right: taper,
    }),
  }));
}

/**
 * sin(kx) / sin(nx) with the common sin(x) cancelled. Expand each multiple
 * as a sum of cosines. The denominator stays positive even when the angle
 * rounds to zero, where the ratio tends to k/n.
 *
 * @reference [DLMF 18.5.2](https://dlmf.nist.gov/18.5#E2)
 */
function sineRatio(step: number, count: number): (k: number) => Ratio {
  const multiple = (k: number): Ratio => {
    let value: Ratio = k % 2;
    for (let i = k - 1; i > 0; i -= 2) {
      const term = scaled<never>(2, { function: "cos", of: i * step });
      value = value === 0 ? term : sum<never>(value, term);
    }
    return value;
  };
  const denominator = multiple(count);
  return (k) => ({ operator: "/", left: multiple(k), right: denominator });
}
