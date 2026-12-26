import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { grooves } from "../detail-forms/grooves";
import { ribbedForm } from "../detail-forms/ribbedForm";
import { turnedForm } from "../detail-forms/turnedForm";
import { PROP_DRESSES } from "../prop-detail/PROP_DRESSES";

/** What shows on the lights that a hand carries. Design choices. */
export const HAND_LIGHT_DRESSES = {
  /** A stave that thickens to its head, and rags wound round that and bound at both ends. */
  fireTorch: [
    [/^shaft$/, turnedForm([[0.7, 0], [0.86, 0, 0.2], [0.88, 0.3], [0.94, 0.7], [1, 0.96], [1, 1]])],
    [/^head$/, turnedForm([
      [0.62, 0], [0.74, 0.03], [0.74, 0.08], [0.9, 0.12], ...grooves(0.14, 0.84, 6, 0.9), [0.9, 0.88],
      [0.76, 0.91], [0.76, 0.95], [0.66, 0.98], [0.5, 1],
    ])],
  ],

  /** A lantern's soldered tank on its foot, its collar and the finger end of its lever. */
  lantern: [
    [/^fount$/, turnedForm([
      [0.9, 0], [0.97, 0.01], [1, 0.05], [1, 0.12], [0.95, 0.16], [0.94, 0.5], [0.95, 0.82], [1, 0.86], [1, 0.94],
      [0.97, 1],
    ])],
    [/^collar$/, ROUND_DRESSES.easedRing],
    [/^lever$/, turnedForm([
      [1, 0], [1, 1, -3], [1.5, 1, -2.6], [1.8, 1, -1.8], [1.6, 1, -0.8], [0.8, 1],
    ])],
  ],

  /** A machined flashlight: a tail cap, a knurled grip and its push switch. */
  torch: [
    [/^barrel$/, ribbedForm(
      36,
      [[0, 0], [0.5, 1]],
      [
        [0, 0.9, 0.9], [0.01, 0.98, 0.98], [0.12, 0.98, 0.98], [0.124, 0.92, 0.92], [0.136, 0.92, 0.92],
        [0.14, 0.98, 0.98], [0.18, 0.98, 0.98], [0.19, 0.95, 1], [0.6, 0.95, 1], [0.61, 1, 1], [1, 1, 1],
      ],
    )],
    [/^button$/, PROP_DRESSES.button],
  ],
} as const satisfies Readonly<Record<string, readonly IDetailForm.Row[]>>;
