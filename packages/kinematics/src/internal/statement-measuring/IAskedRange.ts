/** The values that are asked at one second, with how fast they change there. */
export interface IAskedRange {
  /** Least value, or negative infinity. */
  readonly least: number;

  /** Greatest value, or infinity. */
  readonly most: number;

  /** Change of the least value per second. */
  readonly leastRate: number;

  /** Change of the greatest value per second. */
  readonly mostRate: number;
}
