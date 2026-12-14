import type { IAt } from "./IAt";
import { captureBinding } from "./captureBinding";

/** Bind a named reader and deliver its refusal on the original read path. */
export function bindLeaf<Value, Input>(
  bind: () => IAt<Value, Input>,
): IAt<Value, Input> {
  const read = captureBinding(bind);
  return (t, input) => (input === undefined ? read()(t) : read()(t, input));
}
