/** A canonical ordered pair of combined rest triangle ordinals. */
export interface IHumanContactWitness {
  readonly triangle: number;
  readonly other: number;
  /** Facing within the contact margin alone cannot establish a crossing. */
  readonly kind: "piercing" | "overlap" | "facing";
}
