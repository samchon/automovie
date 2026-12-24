import type { SmokingPropDrawKind } from "./SmokingPropDrawKind";
import { kindsOf } from "../authored-measures/kindsOf";

/**
 * Every kind, for a caller that reads one at run time.
 */
export const SMOKING_PROP_DRAW_KINDS: readonly SmokingPropDrawKind[] = kindsOf<SmokingPropDrawKind>({
  cigarette: true,
  lighter: true,
});
