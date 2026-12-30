import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { sectionedForm } from "../detail-forms/sectionedForm";
import type { LongImplementDrawDimension } from "./LongImplementDrawDimension";

const quantityOf = quantity<LongImplementDrawDimension>;

/**
 * The forged head of an axe: a poll with broken edges, cheeks that draw in below the eye and a
 * convex bit that flares to the full edge.
 */
export function detailForestAxe(): AutoMovieArchetypeDetail.ISelection<LongImplementDrawDimension>["drawings"] {
  const [edge, thick, bit] = [
    quantityOf("edge"),
    quantityOf("headThickness"),
    quantityOf("bitThickness"),
  ];
  const [cheek, length] = [quantityOf("cheekLength"), quantityOf("headLength")];
  /** One section by its places between poll, cheeks and edge, and its shares of both thicknesses. */
  const row = (
    [ofCheek, ofLength]: readonly [number, number],
    [ofThick, ofBit]: readonly [number, number],
    deep: number,
    flat: number,
  ) => {
    const x = (share: number) => scaled(
      scaled<LongImplementDrawDimension>(0.5, share),
      sum(scaled(ofThick, thick), scaled(ofBit, bit)),
    );
    const z = (share: number) =>
      scaled(
        scaled<LongImplementDrawDimension>(scaled<LongImplementDrawDimension>(0.5, share), deep),
        edge,
      );
    const back = scaled(-1, z(flat));
    return {
      y: sum(scaled(ofCheek, cheek), scaled(ofLength, length)),
      corners: [
        [x(-0.7), z(-1)], [x(0.7), z(-1)], [x(1), back], [x(1), z(flat)],
        [x(0.7), z(1)], [x(-0.7), z(1)], [x(-1), z(flat)], [x(-1), back],
      ] as const,
    };
  };
  return [
    {
      part: "head",
      form: sectionedForm<LongImplementDrawDimension>([
        row([0, 0], [0.88, 0], 0.88, 0.84),
        row([0.08, 0], [1, 0], 0.94, 0.88),
        row([0.45, 0], [1, 0], 0.9, 0.86),
        row([1, 0], [0.94, 0], 0.88, 0.84),
        row([0.62, 0.38], [0.66, 0.2], 0.9, 0.86),
        row([0.28, 0.72], [0.3, 0.6], 0.95, 0.92),
        row([0.06, 0.94], [0.04, 0.9], 0.99, 0.96),
        row([0, 1], [0, 0.4], 1, 0.98),
      ]),
    },
  ];
}
