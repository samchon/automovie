/** A value that is passed at a parameter, or at a share of the time. */
export interface IWayPoint {
  /** The parameter. */
  readonly at: number;

  /** One number for each component. */
  readonly value: readonly number[];

  /** The stated first derivative over the parameter, or `null`. */
  readonly slope: readonly number[] | null;

  /** The end of the preceding spline at a declared cut. */
  readonly incoming?: {
    readonly value: readonly number[];
    readonly slope: readonly number[];
  };

  /** The stated second derivative at the begin, or `null`. */
  readonly bend: readonly number[] | null;

  /** Whether the direction may jump here, at rest. */
  readonly corner: boolean;

  /** Greatest distance by which it may be missed. With 0 it is met. */
  readonly round: number;
}
