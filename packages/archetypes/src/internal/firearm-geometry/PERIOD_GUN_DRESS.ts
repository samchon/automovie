import type { IDetailForm } from "../detail-forms/IDetailForm";
import { workedEdge } from "../detail-forms/workedEdge";
import { LOCK_DRESS } from "./LOCK_DRESS";

/** The fore-stock and the lock of a matchlock and of a percussion rifle. Design choices. */
export const PERIOD_GUN_DRESS: readonly IDetailForm.Row[] = [
  [
    /^fore-stock$/,
    workedEdge(
      "x",
      [
        [0, 0],
        [0.985, 0],
        [1, 0.04],
      ],
      0.15,
    ),
  ],
  ...LOCK_DRESS,
];
