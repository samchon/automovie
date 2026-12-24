import type { IRefusal } from "./IRefusal";

/**
 * What one stage of a performance could bind, and what it refused.
 *
 * A stage names each refused action once and goes on with the next one, so one
 * run tells every fault. What it did bind holds nothing of a refused action.
 */
export interface IStage<T> {
  readonly value: T;
  readonly refusals: readonly IRefusal[];
}
