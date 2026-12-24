/** Where a solid stands in the declared rig. */
export interface IRigSolidPlace {
  /** Number of its link. */
  readonly link: number;

  /** Its number among the solids of the link. */
  readonly index: number;
}
