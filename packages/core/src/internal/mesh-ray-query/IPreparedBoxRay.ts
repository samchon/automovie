/** Unit direction and conservative box entry distance for a closed ray segment. */
export interface IPreparedBoxRay {
  readonly dx: number;
  readonly dy: number;
  readonly dz: number;
  entry(
    low: ArrayLike<number>,
    high: ArrayLike<number>,
    lo?: number,
    hi?: number,
  ): number | null;
}
