import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { edgedForm } from "../detail-forms/edgedForm";
import { turnedForm } from "../detail-forms/turnedForm";

/** Which form draws each part of the targets. The scoring face stays the plane that is scored on. */
export const TARGET_DRESSES = {
  /** A round board bound by a metal band, its back sunk behind the band. */
  round: [[/^body$/, turnedForm([
    [0, 0.1], [0.93, 0.1], [0.95, 0], [0.985, 0], [1, 0.05], [1, 0.3], [0.99, 0.33], [0.99, 0.67], [1, 0.7], [1, 1],
  ])]],
  /** A butt of foam in three layers on a wooden stand. */
  square: [
    [/^body$/, edgedForm("z", "z", 0.1, [
      [0, 0.06], [0.05, 0], [0.32, 0], [0.33, 0.03], [0.34, 0], [0.65, 0], [0.66, 0.03], [0.67, 0], [0.95, 0], [1, 0.06],
    ])],
    [/^leg(Left|Right)$/, APPARATUS_DRESSES.cappedPost], [/^crossbar$/, ROUND_DRESSES.bar], [/^ledge$/, APPARATUS_DRESSES.sheetY],
  ],
} as const satisfies Readonly<Record<string, readonly IDetailForm.Row[]>>;
