import type { ITrafficSpan } from "./ITrafficSpan";

export interface ITrafficCrossing {
  readonly spans: readonly ITrafficSpan[];
  readonly priority: boolean;
}
