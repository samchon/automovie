/** What is known of one number over a part of time without a knot. */
export interface INumberRates {
  /** Its value at the begin of the part. */
  readonly begin: number;

  /** Its least value. */
  readonly least: number;

  /** Its greatest value. */
  readonly greatest: number;

  /** Greatest size of the number and of its first to fourth rate. */
  readonly rates: Float64Array;
}
