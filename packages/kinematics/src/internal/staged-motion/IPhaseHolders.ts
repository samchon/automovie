/** What the relations of one phase say of the root of each body. */
export interface IPhaseHolders {
  /** Number of the relation in whose frame each body is curved, -1 for the world. */
  readonly holders: Int32Array;

  /** Numbers of the relations that give each body a part of its place, rising. */
  readonly givers: readonly (readonly number[])[];
}
