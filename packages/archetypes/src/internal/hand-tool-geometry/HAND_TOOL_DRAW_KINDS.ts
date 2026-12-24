import type { HandToolDrawKind } from "./HandToolDrawKind";
import { kindsOf } from "../authored-measures/kindsOf";

/** Accepted saved tool selectors in gallery order. */
export const HAND_TOOL_DRAW_KINDS: readonly HandToolDrawKind[] = kindsOf<HandToolDrawKind>({
  hammer: true,
  saw: true,
  screwdriver: true,
  spoon: true,
  fork: true,
  ladle: true,
  knife: true,
  primingWire: true,
});
