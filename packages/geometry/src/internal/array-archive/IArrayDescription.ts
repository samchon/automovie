/** What stands in place of an array where a file is only described. */
export interface IArrayDescription {
  /** Name of its type, such as `Float32Array`. */
  readonly type: string;

  /** Its number of elements. */
  readonly length: number;
}
