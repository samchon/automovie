/** What a relation bears of a body that stands on others. */
export interface IBearing {
  /** Number of the relation. */
  readonly relation: number;

  /** Which of its two frames lies on what bears, 0 for `a` and 1 for `b`. */
  readonly bearer: 0 | 1;

  /** Newtons, or `null` where a body above states no mass. */
  readonly weight: number | null;

  /** Force into this patch, in newtons. */
  readonly normal: number | null;
}
