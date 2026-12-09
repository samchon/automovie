/** Axial station deltas (mm) relative to the reference trunk-neck-head skeleton. */
export interface IHumanTrunkLengthDeltas {
  /** Rigid pelvis / hip-centre axial shift along the trunk path, mm. */
  readonly shift: number;
  /** Change in hip-to-suprasternale trunk length, mm. */
  readonly trunk: number;
  /** Change in suprasternale-to-bitragion neck length, mm. */
  readonly neck: number;
  /** Change in bitragion-to-crown cranial height, mm. */
  readonly head: number;
}
