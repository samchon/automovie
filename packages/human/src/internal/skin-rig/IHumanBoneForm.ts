/** How a segment's bone lies in its section, in shares of the person's own skin. */
export interface IHumanBoneForm {
  /**
   * Radius of the bone against the radius of the skin round it.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly bone: number;

  /** Where the bone lies nearer to the skin on one side. Without it, it lies round the line of the joints. */
  readonly toward?: IHumanBoneForm.IToward;

  /** The segment ends in the middle of its own skin, whatever rides it, as a skull does. */
  readonly ends?: true;
}

export namespace IHumanBoneForm {
  export interface IToward {
    /** Degrees about the bone, from the outer side towards the front. */
    readonly direction: number;

    /** Way from the line of the joints, as a share of the mean radius of the segment's skin. */
    readonly share: number;
  }
}
