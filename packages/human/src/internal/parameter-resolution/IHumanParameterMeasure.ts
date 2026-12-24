/**
 * A measure in the unit of its field, which nothing but its sign bounds.
 *
 * A length or a girth is `positive`, a distance that may vanish is `unsigned`, and
 * an offset between two places along an axis is `signed`.
 */
export interface IHumanParameterMeasure {
  readonly type: "measure";
  readonly sign: "positive" | "unsigned" | "signed";
  /** Unit of an index, which is a share or a hundredfold one. Omit it for a length in millimetres. */
  readonly unit?: "percent" | "ratio";
  readonly optional?: boolean;
}
