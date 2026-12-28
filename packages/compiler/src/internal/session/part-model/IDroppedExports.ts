/**
 * Public export identifiers that were declared on a part (or an inactive variant) and omitted
 * by choice evaluation, without being replaced by a surviving export of the same name.
 */
export interface IDroppedExports {
  /** Omitted public port names. */
  readonly ports?: readonly string[];

  /** Omitted public site names. */
  readonly sites?: readonly string[];

  /** Omitted public control names. */
  readonly controls?: readonly string[];

  /** Omitted public boundary names. */
  readonly boundaries?: readonly string[];

  /** Omitted public band names. */
  readonly bands?: readonly string[];
}
