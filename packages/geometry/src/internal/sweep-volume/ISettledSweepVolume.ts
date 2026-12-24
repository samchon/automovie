/** The joint factor that a volume search returns, with the volume at it. */
export interface ISettledSweepVolume {
  /** Common scale of the joints, dimensionless. */
  readonly factor: number;

  /** Volume at that factor, cubic metres. */
  readonly volume: number;

  /** Whether the volume is the target within the tolerance of the search. */
  readonly kept: boolean;
}
