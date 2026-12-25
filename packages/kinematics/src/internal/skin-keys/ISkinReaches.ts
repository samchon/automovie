/** How far the skin of each region and joint lies from the link that carries it. */
export interface ISkinReaches {
  /** Metres for each region of the contact. Empty without one. */
  readonly regions: readonly number[];

  /** Metres for each joint of the skin. Empty without correctives and strain. */
  readonly joints: readonly number[];
}
