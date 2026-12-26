/** Internal helpers for legged gait pass counts. */
export namespace legsHelpers {
  /** The order of the feet and the number of passes. */
  export interface IOrder {
    readonly feet: Readonly<Record<string, number>>;
    readonly passes: number;
  }

  /** Passes until the last foot has done its last one. */
  export function passed({ feet, passes }: IOrder): number {
    return passes + Math.max(...Object.values(feet));
  }
}
