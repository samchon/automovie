import type { IHangingSpan } from "./IHangingSpan";

/** A free stretch of a line that hangs. */
export interface IHangingStretch {
  readonly type: "hanging";
  readonly span: IHangingSpan;

  /** What the stretch does not meet, or `null`. */
  readonly unmet: IHangingStretch.Unmet | null;
}
export namespace IHangingStretch {
  /**
   * Why a stretch is not the declared one.
   *
   * - `order`: its length does not reach over all the supports that it meets in their order, so
   *   it hangs as if there were none.
   * - `contact`: it is not shown that the places where it leaves its supports lie within a
   *   sixteenth of the tolerance of the exact ones, or the line bends on one of them by more.
   */
  export type Unmet = "contact" | "order";
}
