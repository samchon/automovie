import type { M } from "./M";
import type { Weight } from "./Weight";
import { allocated } from "./allocated";

/** A positional value in a declared draw. */
export function share(value: M): Weight {
  return allocated(value);
}
