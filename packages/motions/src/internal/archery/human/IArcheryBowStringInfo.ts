/** Bow string geometry read from a staged bow prop's rest affordances. */
export interface IArcheryBowStringInfo {
  /** Maximum string slider travel from brace to full draw, metres. */
  readonly maxTravel: number;

  /** Distance along the arrow line from `grip` back to braced `nock`, metres. */
  readonly braceOffset: number;

  /** Whether the bow prop declares an articulable `string` slider. */
  readonly hasStringArticulation: boolean;
}
