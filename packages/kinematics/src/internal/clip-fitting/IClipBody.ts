/** A swept rig with the places of its sites. */
export interface IClipBody {
  /** The links as a sweep returns them, seven numbers for each. */
  readonly links: Float64Array;

  /** The place of each site that a link carries, three numbers for each. */
  readonly sites: Float64Array;
}
