import { kindsOf } from "../authored-measures/kindsOf";
import type { WornPropDrawKind } from "./WornPropDrawKind";

/** The four accepted selectors in gallery order. */
export const WORN_PROP_DRAW_KINDS: readonly WornPropDrawKind[] = kindsOf<WornPropDrawKind>(
  {
    watch: true,
    hat: true,
    spectacles: true,
    helmet: true,
  },
);
