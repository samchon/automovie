/** Only a fully checked agreement can be consumed. */
export interface ITimed<T> {
  readonly success: true;
  readonly value: T;
}
