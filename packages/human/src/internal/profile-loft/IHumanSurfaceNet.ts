/**
 * Material rows of one construction before texture seams duplicate them.
 *
 * Each rim carries two paths in the same anatomical direction, upper
 * then lower. Lip and slit paths share their two corners. A lid turns
 * between sections at both corners, so neither endpoint is shared.
 *
 * Paired paths contain the common knots of both sides. A knot present
 * only on one side addresses the opposite interval at its own fraction.
 * A split lists the directed parent endpoints and intervening samples.
 * Child i covers [i/n, (i+1)/n] for n edges. A later split can start
 * on either side of that child. Compose the fractions in list order,
 * reversing them when the parent endpoints occur in reverse order.
 * Rows refer to physical vertices even when the two walls coincide.
 */
export interface IHumanSurfaceNet {
  readonly rims: Readonly<Record<string, readonly [Int32Array, Int32Array]>>;
  readonly splits: readonly Int32Array[];
  /** Directed mesh edges witnessed on an exposed subtraction, including unlabelled rims. */
  readonly cuts?: readonly IHumanSurfaceNet.ICut[];
}

export namespace IHumanSurfaceNet {
  /** Child indices in the actual composed tree, after paired placements. */
  export interface ICut {
    /** Index into the part table, preserved by registration as an owner index. */
    readonly owner: number;
    /** Null when several negative occurrences have the same part name. */
    readonly occurrence: { readonly stock: readonly number[]; readonly cutter: readonly number[] } | null;
    /** Consecutive physical endpoint pairs in the winding of the cutter face. */
    readonly edges: Int32Array;
  }
}
