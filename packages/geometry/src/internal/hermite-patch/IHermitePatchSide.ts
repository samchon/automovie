/** Directed reference to one curve in a Hermite patch network. */
export interface IHermitePatchSide {
  readonly curve: number;
  readonly reverse?: boolean;
  /** Negate the curve's transverse derivative when entering this patch from the opposite side. */
  readonly flipTangent?: boolean;
}
