import type { IRatio } from "./IRatio";
import type { ISourceEvent } from "./ISourceEvent";

export interface ISourceRange {
  readonly start: IRatio;
  readonly end: IRatio;
  readonly events: readonly ISourceEvent[];
}
