/**
 * What a result reads of a posed rig.
 *
 * Two poses whose frames and values have the same bits here give the same result bit for bit.
 */
export interface IRigDependency {
  /** Numbers of the links whose frames it reads, rising. */
  readonly links: readonly number[];

  /** Numbers of the coordinates whose values it reads, rising. A value that it reads off frames is not among them. */
  readonly coordinates: readonly number[];
}
