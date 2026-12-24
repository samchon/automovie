import { kindsOf } from "../authored-measures/kindsOf";
import type { GroomingPropDrawKind } from "./GroomingPropDrawKind";

/** The kinds of things to care for a body with, in the order in which they are listed. */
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
