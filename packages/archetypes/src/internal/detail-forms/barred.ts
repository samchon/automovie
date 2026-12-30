import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "./IDetailForm";
import { bodies } from "./bodies";
import { pocket } from "./pocket";
import { slab } from "./slab";

/**
 * A rounded rim round upright openings, as a siderail, a chair's back or a grille has. A design
 * choice.
 *
 * @param axis The axis through its thickness.
 * @param share How much of its place each opening takes; the rest is a bar.
 * @param rise From where to where the openings run up Y.
 */
export function barred(
  axis: "x" | "z",
  openings: IDetailForm.Length<never>,
  share: number = 0.8,
  rise: readonly [from: number, to: number] = [-0.36, 0.38],
): IDetailForm.Dress {
  // The rim leaves 92 percent of the width for the row of openings.
  const pitch = { operator: "/", left: 0.92, right: openings } as const;
  const middle = difference<never>(scaled<never>(0.5, pitch), 0.46);
  const half = scaled<never>(scaled<never>(0.5, share), pitch);
  const opening = pocket(-0.5, 0.5, [
    difference<never>(middle, half),
    sum<never>(middle, half),
  ], rise, 0.4);
  return bodies(slab(axis, [
    [-0.5, 0.2, 0.6],
    [0, 0, 0.6],
    [0.5, 0.2, 0.6],
  ], [{ sections: opening, count: openings, step: [pitch, 0] }]));
}
