/** Preorder median-split static BVH over triangle primitives for bottom-up refit and FWN queries. */
export interface IFastWindingBvh {
  readonly order: Int32Array;
  readonly left: Int32Array;
  readonly right: Int32Array;
  readonly start: Int32Array;
  readonly count: Int32Array;
  readonly nodeCount: number;
  readonly maxLeafCount: number;
}
