/** Declaration numbers in their original order for one step of this schedule. */
export interface IStepInputs {
  readonly changes: readonly number[];
  readonly relations: readonly number[];
  readonly turns: readonly number[];
  readonly durations: readonly number[];
  readonly unplaced: readonly number[];
  readonly wishes: ReadonlyMap<number, readonly number[]>;
}
