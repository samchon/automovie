/** One physical owner can be retained by multiple values and headers. */
export interface IAllocation {
  readonly bytes: number;
  references: number;
}
