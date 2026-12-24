import type { ICarriage } from "./ICarriage";

/** A movement that comes and goes at a rate, however long it lasts. */
export interface IRhythm extends Omit<ICarriage.ISwing["repeat"], "count"> {
  /**
   * Swings a minute. As many as come nearest to it fill the time, one at least.
   *
   * @exclusiveMinimum 0
   */
  readonly perMinute: number;
}
