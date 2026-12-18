/** The values one dimension may still take. */
export interface IModelRange {
  /** Least value. */
  lower: number;

  /** Greatest value. */
  upper: number;

  /** Whether only whole numbers count. */
  whole: boolean;
}
