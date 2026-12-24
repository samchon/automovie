/** Relations by which one link leads one body whole. */
export interface ILeadGroup {
  /** Numbers of the relations that hold. */
  readonly relations: readonly number[];

  /** Name of the leading link, or `null` for a frame that is rigid in none. */
  readonly link: string | null;

  /** Number of the body that is led. */
  readonly body: number;
}
