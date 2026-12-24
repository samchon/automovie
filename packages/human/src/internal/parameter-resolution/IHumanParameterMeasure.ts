/**
 * A measure in the unit of its field, which nothing but its sign bounds.
 *
 * A length or a girth is `positive`, a distance that may vanish is `unsigned`, and
 * an offset between two places along an axis is `signed`.
 */
export interface IHumanParameterMeasure {
  readonly type: "measure";
  readonly sign: "positive" | "unsigned" | "signed";
  readonly optional?: boolean;
}
