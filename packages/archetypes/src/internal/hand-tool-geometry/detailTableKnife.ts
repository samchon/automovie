import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { sectionedForm } from "../detail-forms/sectionedForm";
import type { HandToolDrawDimension } from "./HandToolDrawDimension";

const quantityOf = quantity<HandToolDrawDimension>;

/** The round of the tip: shares of the way from its shoulder to its end, and of the blade's width. */
const TIP: readonly (readonly [along: number, wide: number])[] = [
  [0.26, 0.966],
  [0.5, 0.866],
  [0.707, 0.707],
  [0.866, 0.5],
  [0.966, 0.26],
  [1, 0.04],
];

/**
 * The ground blade of a table knife: a flat back, a hollow before the bolster and an edge ground
 * from half its width.
 */
export function detailTableKnife(): AutoMovieArchetypeDetail.ISelection<HandToolDrawDimension>["drawings"] {
  const [blade, width, thickness] = [
    quantityOf("blade"),
    quantityOf("bladeWidth"),
    quantityOf("bladeThickness"),
  ];
  const back = scaled(-0.5, width);
  const row = (
    y: Parameters<typeof scaled<HandToolDrawDimension>>[1],
    wide: number,
  ) => {
    const reach = sum(thickness, scaled(wide, difference(width, thickness)));
    const x = (share: number) => scaled(scaled<HandToolDrawDimension>(0.5, share), thickness);
    const z = (share: number) => sum(back, scaled(share, reach));
    return {
      y,
      corners: [
        [x(-0.8), back], [x(0.8), back], [x(1), z(0.08)], [x(0.9), z(0.5)], [x(0.12), z(1)],
        [x(-0.12), z(1)], [x(-0.9), z(0.5)], [x(-1), z(0.08)],
      ] as const,
    };
  };
  const shoulder = difference(blade, width);
  return [{
    part: "blade",
    form: sectionedForm<HandToolDrawDimension>([
      row(0, 0.72),
      row(scaled(0.04, blade), 0.74),
      row(scaled(0.1, blade), 0.96),
      row(scaled(0.16, blade), 1),
      row(shoulder, 1),
      ...TIP.map(([along, wide]) => row(sum(shoulder, scaled(along, width)), wide)),
    ]),
  }];
}
