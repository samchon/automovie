import type { IDetailForm } from "./IDetailForm";
import { bodies } from "./bodies";
import { evenSpans } from "./evenSpans";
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
  openings: number,
  share: number = 0.8,
  rise: readonly [from: number, to: number] = [-0.36, 0.38],
): IDetailForm.Dress {
  return bodies(
    slab(
      axis,
      [
        [-0.5, 0.2, 0.6],
        [0, 0, 0.6],
        [0.5, 0.2, 0.6],
      ],
      evenSpans(openings, share).map(([from, to]) =>
        pocket(-0.5, 0.5, [0.92 * from, 0.92 * to], rise, 0.4),
      ),
    ),
  );
}
