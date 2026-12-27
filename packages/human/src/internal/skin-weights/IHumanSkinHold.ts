/** A ring of skin past which no turn of a limb reaches: one round a limb follows that limb alone, and one round the trunk no limb. */
export interface IHumanSkinHold {
  /** The bone round which the ring runs. */
  readonly bone: string;

  /** The joint to which the bone runs, square to which the ring lies. `null` for a level one. */
  readonly toward: string | null;

  /** Height of the ring over the lowest skin, metres. One round a limb crosses the hanging limb there. */
  readonly height: number;
}
