/** One part in a namespace that holds several kinds of parts. */
export interface IRigPart<Kind extends string> {
  /** Which kind it is. */
  readonly kind: Kind;

  /** Its number in its list of the declared rig. */
  readonly index: number;
}
