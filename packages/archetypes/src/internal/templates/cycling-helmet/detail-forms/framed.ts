import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { ICellDress } from "./ICellDress";
import type { IDetailForm } from "./IDetailForm";
import { bodies } from "./bodies";
import { outline } from "./outline";
import { pocket } from "./pocket";
import { slab } from "./slab";

/**
 * A board whose rails and stiles stand out round one or more panels on both of its faces. A
 * design choice.
 *
 * @param axis The axis through its thickness.
 * @param margin Width of the frame as a share of each side, or in shares of the shortest side.
 * @param field Whether the middle of each panel rises again with a slope round it.
 * @param panels How many panels lie along the section's first and second axis.
 */
export function framed(
  axis: IDetailForm.Axis,
  margin: number | { readonly wide: number } = 0.1,
  field: boolean = false,
  [columns, rows]: readonly [number, number] = [1, 1],
): IDetailForm.Dress {
  const spans = (count: number, inset: number): ICellDress.Span[] => {
    const place = (edge: number, side: 1 | -1): ICellDress.Place => {
      const share = quotient<never>(sum<never>(edge, scaled<never>(side, inset)), count);
      const at = difference<never>(share, 0.5);
      // An inner bar shares its width between the panels on either side.
      const width = scaled<never>(side, edge === 0 || edge === count ? 1 : 0.5);
      return typeof margin === "number"
        ? sum<never>(at, scaled<never>(width, margin))
        : [at, scaled<never>(width, margin.wide)];
    };
    return Array.from({ length: count }, (_, i) => [place(i, 1), place(i + 1, -1)]);
  };
  const cells = (
    inset: number,
  ): (readonly [ICellDress.Span, ICellDress.Span])[] =>
    spans(columns, inset).flatMap((a) =>
      spans(rows, inset).map((b) => [a, b] as const),
    );
  const low = cells(0.05);
  const high = cells(0.12);
  return bodies(
    slab(axis, [[-0.5, 0], [0.5, 0]], cells(0).flatMap(([a, b]) => [
      pocket(-0.5, -0.24, a, b),
      pocket(0.24, 0.5, a, b),
    ])),
    ...(field ? low.map(([a, b], i): ICellDress.IBody => {
      const foot = outline(a, b);
      const top = outline(...high[i]!);
      return { axis, sections: [
        { station: -0.44, outline: top }, { station: -0.2, outline: foot },
        { station: 0.2, outline: foot }, { station: 0.44, outline: top },
      ] };
    }) : []),
  );
}
