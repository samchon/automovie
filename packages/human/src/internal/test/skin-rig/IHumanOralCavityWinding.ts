/** Result of solid-angle winding against a rim-capped oral cavity volume. */
export interface IHumanOralCavityWinding {
  readonly closed: boolean;
  readonly inside: boolean;
  readonly winding: number;
  readonly reason?: string;
}
