type Vector = readonly [number, number, number];

/**
 * Reusable zero-allocation tangent-plane workspace for repeated vertex moves in
 * {@link untangleLoftFaces}.
 *
 * `probeZero` evaluates energy, gradient and Hessian at `(0, 0)` without
 * allocating a coefficient array when no buffer is yet sized for the ring (so
 * zero-slope vertices allocate zero bytes). When a move continues past `(0, 0)`,
 * `prepare` grows the shared coefficient buffer at most once to the maximum
 * ring degree encountered, and subsequent moves populate it in the same single
 * pass as `probeZero`.
 */
export interface ILoftRingWorkspace {
  readonly probeZero: (
    positions: ArrayLike<number>,
    facing: ArrayLike<number>,
    from: Vector,
    axes: readonly [Vector, Vector],
    sides: ArrayLike<number>,
    round: number,
  ) => Float64Array;
  readonly prepare: () => void;
  readonly sum: (u: number, v: number) => number;
  readonly full: (u: number, v: number) => Float64Array;
}
