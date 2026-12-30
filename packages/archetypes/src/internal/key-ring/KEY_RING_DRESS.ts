import type { IDetailForm } from "../detail-forms/IDetailForm";
import { workedEdge } from "../detail-forms/workedEdge";

/** The keys cut to their outlines with their edges broken. */
export const KEY_RING_DRESS: readonly IDetailForm.Row[] = [
  [
    /^key(?:\d+|\{key\})(Bow|Blade)$/,
    workedEdge("x", [
      [0, 0.01],
      [0.2, 0],
      [0.8, 0],
      [1, 0.01],
    ]),
  ],
];
