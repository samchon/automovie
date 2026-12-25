/** What one number may be. */
export interface INumberBounds {
  /** Least value. */
  readonly least?: number;

  /** Value that it has to exceed. */
  readonly above?: number;

  /** Greatest value. */
  readonly most?: number;

  /** Value that it has to stay below. */
  readonly below?: number;

  /** Whether only whole numbers count. */
  readonly whole?: boolean;

  /** Unit of the number. Absent, it has none. */
  readonly unit?: string;
}
