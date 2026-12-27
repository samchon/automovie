import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { ITackForm } from "./ITackForm";

/** The sizes of all pieces that an animal wears, as its draw takes them. */
export function drawTack(
  forms: readonly Pick<ITackForm, "measures">[],
): Required<Pick<IAutoMovieModelDraw, "units" | "fixed" | "limits">> {
  const rows = forms.flatMap(({ measures }) => Object.entries(measures ?? {}));
  return {
    units: Object.fromEntries(
      rows.map(([name, { limit }]) => [name, limit.unit]),
    ),
    fixed: Object.fromEntries(rows.map(([name, { value }]) => [name, value])),
    limits: Object.fromEntries(rows.map(([name, { limit }]) => [name, limit])),
  };
}
