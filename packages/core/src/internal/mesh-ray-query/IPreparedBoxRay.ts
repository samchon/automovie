/** Unit direction and conservative box entry distance for a closed ray segment. */
export interface IPreparedBoxRay {
  readonly ox: number;
  readonly oy: number;
  readonly oz: number;
  readonly vx: number;
  readonly vy: number;
  readonly vz: number;
  readonly length: number | null;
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
