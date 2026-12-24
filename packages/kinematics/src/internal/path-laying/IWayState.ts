/** Value and first two derivatives of a way at one place, one number for each axis. */
export interface IWayState {
  readonly value: readonly number[];
  readonly slope: readonly number[];
  readonly bend: readonly number[];
}
