/** A canonical ordered pair of the mesh's triangle ordinals. */
export interface IRegionContactWitness {
  readonly triangle: number;
  readonly other: number;
  /** Facing within the contact margin alone cannot establish a crossing. */
  readonly kind: "piercing" | "overlap" | "facing";
}
