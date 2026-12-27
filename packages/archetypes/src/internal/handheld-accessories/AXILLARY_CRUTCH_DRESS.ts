import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { carvedForm } from "../detail-forms/carvedForm";
import { PROP_DRESSES } from "../prop-detail/PROP_DRESSES";

/** What an underarm crutch shows: its ferrule, its foam grip and the saddle of its pad. */
export const AXILLARY_CRUTCH_DRESS: readonly IDetailForm.Row[] = [
  [/^shaft$/, PROP_DRESSES.ferruledPole],
  [/^handgrip$/, ROUND_DRESSES.contouredGrip],
  // The top sinks in the middle, where the side of the chest lies on it.
  [/^pad$/, carvedForm("z", [
    [0, 0.7, 0.7, 3], [0.03, 0.9, 0.9, 3], [0.1, 1, 1, 3], [0.25, 1, 0.92, 3, 0, -0.08], [0.5, 0.96, 0.84, 3, 0, -0.16],
    [0.75, 1, 0.92, 3, 0, -0.08], [0.9, 1, 1, 3], [0.97, 0.9, 0.9, 3], [1, 0.7, 0.7, 3],
  ])],
];
