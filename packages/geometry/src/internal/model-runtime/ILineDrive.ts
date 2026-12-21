/** Dot products in the rotating limb plane, invariant under a rigid mount. */
export interface ILineDrive {
  readonly initial: number;
  readonly transverse: number;
  readonly along: number;
  readonly across: number;
  readonly rise: number;
}
