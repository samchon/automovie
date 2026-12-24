/** One leg of a route. */
export interface IRouteLeg {
  /** Metres over the ground. */
  readonly length: number;

  /** The bend to the left at both ends, one over metres. It is linear between them. */
  readonly bend: { readonly begin: number; readonly end: number };

  /** Metres gained for each metre over the ground. */
  readonly slope: number;

  /** Whether it is gone backward. */
  readonly reverse: boolean;
}
