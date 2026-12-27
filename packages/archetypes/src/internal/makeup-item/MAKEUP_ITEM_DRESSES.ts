import type { AutoMovieArchetypeMakeupItem } from "../../models/props/household/AutoMovieArchetypeMakeupItem";
import { CLAMSHELL_DRESS } from "../compact-mirror/CLAMSHELL_DRESS";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ringForm } from "../detail-forms/ringForm";
import { turnedForm } from "../detail-forms/turnedForm";

/** The visible forms of each kind's round parts. */
export const MAKEUP_ITEM_DRESSES: Readonly<
  Record<AutoMovieArchetypeMakeupItem.Kind, readonly IDetailForm.Row[]>
> = {
  compactMirror: CLAMSHELL_DRESS,
  makeupBrush: [
    // Two crimps hold the hairs and one the handle.
    [/^ferrule$/, turnedForm([
      [0.96, 0], [1, 0.01], [1, 0.1], [0.94, 0.12], [0.94, 0.16], [1, 0.18], [1, 0.66], [0.93, 0.69], [0.93, 0.73],
      [1, 0.76], [0.93, 0.79], [0.93, 0.83], [1, 0.86], [1, 0.99], [0.97, 1],
    ])],
  ],
  mascaraTube: [
    // Two turns of a thread.
    [/^neck$/, ringForm([
      [0.6, 0], [0.6, 0.18], [1, 0.27], [1, 0.35], [0.6, 0.44], [0.6, 0.52], [1, 0.61], [1, 0.69], [0.6, 0.78], [0.6, 1],
      [0, 1], [0, 0],
    ])],
  ],
  mascaraWand: [
    // A round end and a ring let in above the mouth.
    [/^cap$/, turnedForm([
      [0.6, 0], [0.78, 0.008], [0.9, 0.03], [0.97, 0.06], [1, 0.1], [1, 0.84], [0.95, 0.85], [0.95, 0.9], [1, 0.91], [1, 1],
    ])],
  ],
};
