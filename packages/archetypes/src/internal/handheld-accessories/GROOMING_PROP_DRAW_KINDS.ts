import { kindsOf } from "../authored-measures/kindsOf";
import type { GroomingPropDrawKind } from "./GroomingPropDrawKind";

/** Accepted selectors shared by replay, named producers and gallery order. */
export const GROOMING_PROP_DRAW_KINDS: readonly GroomingPropDrawKind[] = kindsOf<GroomingPropDrawKind>(
  {
    tissue: true,
    comb: true,
    toothbrush: true,
    tube: true,
    razor: true,
    lipstick: true,
  },
);
