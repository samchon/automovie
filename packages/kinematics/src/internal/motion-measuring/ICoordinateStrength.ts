/** What one coordinate can give at the value and the speed that it has. */
export interface ICoordinateStrength {
  readonly coordinate: number;

  /** Newtons or newton metres toward greater values. */
  readonly raising: number;

  /** The same toward smaller ones. */
  readonly lowering: number;
}
