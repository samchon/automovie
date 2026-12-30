/** One disagreement between what is published, recorded and planned. */
export interface IArchetypeCatalogFinding {
  /**
   * What disagrees:
   *
   * - `omitted-export`, `omitted-variant`: published at the baseline or added since,
   *   and absent from the inventory.
   * - `omitted-input`: a live call accepts a field absent from its entry.
   * - `omitted-affordance`: an affordance id published by a live call that is
   *   absent from both `contactNames` and `controlNames` in the inventory.
   * - `omitted-use`: an external package reading a live published call that is
   *   absent from the inventory's recorded uses.
   * - `duplicate-entry`: a call that the inventory lists twice.
   * - `unknown-entry`: a call that was never published.
   * - `excluded-entry`: a garment, which this migration leaves out.
   * - `unshared-builder`: calls of one builder whose entries do not all name it.
   * - `missing-destination`, `missing-variant`, `missing-use`: a destination that
   *   does not exist or lacks what an entry sends to it.
   * - `unclaimed-destination`, `unclaimed-variant`, `unclaimed-use`: something a
   *   destination offers that no entry sends to it.
   * - `duplicate-destination`: a destination that is listed twice.
   * - `lost-affordance`, `lost-variant`: a contact, control or choice of a removed
   *   call that no published call of its destination offers.
   */
  readonly kind:
    | "omitted-export"
    | "omitted-variant"
    | "omitted-input"
    | "omitted-affordance"
    | "omitted-use"
    | "duplicate-entry"
    | "unknown-entry"
    | "excluded-entry"
    | "unshared-builder"
    | "missing-destination"
    | "missing-variant"
    | "missing-use"
    | "unclaimed-destination"
    | "unclaimed-variant"
    | "unclaimed-use"
    | "duplicate-destination"
    | "lost-affordance"
    | "lost-variant";

  /** The public call as `<module>#<export>.<method>`, or the destination's key. */
  readonly subject: string;

  /** The variant, name, use or builder at fault, or `null` for the whole subject. */
  readonly detail: string | null;
}
