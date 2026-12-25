import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeDragged } from "../../models/vehicles/land/AutoMovieArchetypeDragged";

type Limits = NonNullable<IAutoMovieModelDraw<AutoMovieArchetypeDragged.Dimension>["limits"]>;

const SPAN = {
  required: true,
  minimum: 0,
  maximum: null,
  open: "minimum",
  unit: "m",
  source: "Measured implement dimension.",
} as const;

const ANY: Limits = {
  length: SPAN,
  width: SPAN,
  mass: { ...SPAN, unit: "kg", source: "Measured implement mass." },
};

/** What the author of each dragged load measures. */
export const DRAGGED_LIMITS: Readonly<Record<AutoMovieArchetypeDragged.Kind, Limits>> = {
  plough: { ...ANY, height: SPAN, handleSpread: SPAN, handleHeight: SPAN },
  harrow: { ...ANY, height: SPAN },
  log: ANY,
  sledge: { ...ANY, height: SPAN, bedLength: { ...SPAN, maximum: "length" } },
};
