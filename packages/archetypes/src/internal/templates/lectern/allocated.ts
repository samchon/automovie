import type { M } from "./M";
import type { Weight } from "./Weight";

/** An allocation share of the enclosing assembly mass. */
export function allocated(share: M): Weight {
  return { type: "allocated", share } as Weight;
}
