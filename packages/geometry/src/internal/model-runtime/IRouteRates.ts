/** How fast the length of a line over round bodies changes on a way that takes one unit of time. */
export interface IRouteRates {
  /** Whether the line is known to pass every body on one side all the way, so its length never jumps. */
  readonly kept: boolean;

  /** Upper bound of how fast its length changes while it is kept, metres. */
  readonly speed: number;

  /** Upper bound of how fast that rate changes, metres, or `Infinity` where nothing bounds it. */
  readonly change: number;
}
