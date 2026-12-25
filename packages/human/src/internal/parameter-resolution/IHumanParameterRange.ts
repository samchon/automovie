/** Closed measurement interval in the field's declared unit. */
export interface IHumanParameterRange {
  readonly type: "range";
  readonly min: number;
  readonly max: number;
  /** Unit of an angle or a hundredfold share. Omit it for a field that names its unit itself, such as a density. */
  readonly unit?: "degree" | "percent";
  readonly integer?: boolean;
  readonly optional?: boolean;
}
