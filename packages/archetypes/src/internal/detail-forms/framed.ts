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
  const place = (at: number, side: 1 | -1, inset: number): ICellDress.Place => {
    // The whole width lies within an outer edge, and half of it on each side of an inner bar.
    const width: number = side * (Math.abs(at) === 0.5 ? 1 : 0.5);
    return typeof margin === "number"
      ? at + width * margin + side * inset
      : [at + side * inset, width * margin.wide];
  };
  const spans = (count: number, inset: number): ICellDress.Span[] =>
    Array.from(
      { length: count },
      (_, i): ICellDress.Span => [
        place(i / count - 0.5, 1, inset / count),
        place((i + 1) / count - 0.5, -1, inset / count),
      ],
    );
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
