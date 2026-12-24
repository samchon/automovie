import type { WornPropDrawKind } from "./WornPropDrawKind";
import { kindsOf } from "../authored-measures/kindsOf";

/** The four accepted selectors in gallery order. */
export const WORN_PROP_DRAW_KINDS: readonly WornPropDrawKind[] = kindsOf<WornPropDrawKind>({
  watch: true,
  hat: true,
  spectacles: true,
  helmet: true,
});
