/** How far a relation is from holding at one pose. */
export interface IRelationMiss {
  /** Metres that are missing; zero or less where the relation holds. */
  readonly missing: number;
  /** What was measured, as a refusal states it after both names. */
  readonly reason: string;
}
