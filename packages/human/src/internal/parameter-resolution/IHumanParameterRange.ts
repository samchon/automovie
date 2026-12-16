/** Closed measurement interval in the field's declared unit. */
export interface IHumanParameterRange {
  readonly type: "range";
  readonly min: number;
  readonly max: number;
  readonly integer?: boolean;
  readonly optional?: boolean;
}
