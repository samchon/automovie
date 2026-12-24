import type { IRead } from "./IRead";
import type { IField } from "./inputs/IField";
import type { IRoot } from "./inputs/IRoot";

/** A place in the declarations that a computation read. */
export interface IInputEdge extends IRead {
  readonly type: "input";

  /** Inline declarations that the reader itself added for this read. */
  readonly inner: readonly IRoot[];

  /** The field that was seen. The same object means the same content. */
  field: IField | undefined;
}
