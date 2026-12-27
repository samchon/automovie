/** A value that depends linearly on the leaders' displacements from a reference point. */
export interface ILeadPlane {
  readonly base: number;

  /** Where the leaders give the base. Omitted for the origin. */
  readonly origin?: readonly number[];

  /** One for each of the others, in their order. */
  readonly slopes: readonly number[];
}
