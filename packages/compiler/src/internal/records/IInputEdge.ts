import type { IRead } from "./IRead";
import type { IRoot } from "./inputs/IRoot";

/** A place in the declarations that a computation read. */
export interface IInputEdge extends IRead {
  readonly type: "input";

  /** Inline declarations that the reader itself added for this read. */
  readonly inner: readonly IRoot[];

  /** Identity of the field, independent of its payload and digest. */
  field: object | undefined;
}
