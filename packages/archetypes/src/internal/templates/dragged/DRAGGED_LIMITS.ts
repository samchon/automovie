import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { DraggedDimension } from "./DraggedDimension";
import type { DraggedKind } from "./DraggedKind";

const SPAN = {
  required: true,
  minimum: 0,
  maximum: null,
  open: "minimum",
  unit: "m",
  source: "Measured implement dimension.",
} as const;

const ANY_LIMITS: NonNullable<IAutoMovieModelDraw<DraggedDimension>["limits"]> = {
  length: SPAN,
  width: SPAN,
  mass: { ...SPAN, unit: "kg", source: "Measured implement mass." },
};

export const DRAGGED_LIMITS: Readonly<Record<DraggedKind, NonNullable<IAutoMovieModelDraw<DraggedDimension>["limits"]>>> = {
  plough: { ...ANY_LIMITS, height: SPAN, handleSpread: SPAN, handleHeight: SPAN },
  harrow: { ...ANY_LIMITS, height: SPAN },
  log: ANY_LIMITS,
  sledge: { ...ANY_LIMITS, height: SPAN, bedLength: { ...SPAN, maximum: "length" } },
};
