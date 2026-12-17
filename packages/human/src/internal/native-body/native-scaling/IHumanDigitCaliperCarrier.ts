/** Path extent and attachment of a candidate finger or toe caliper. */
export interface IHumanDigitCaliperCarrier {
  /** Arm digits belong to the hand and leg digits to the foot. */
  readonly limb: "arm" | "leg";
  /** Whether this digit belongs to the distal knuckle row. */
  readonly knuckle: boolean;
  /** Original path and its ordered material stations in millimetres. */
  readonly family: {
    readonly name: string;
    readonly knots: readonly number[];
  };
}
