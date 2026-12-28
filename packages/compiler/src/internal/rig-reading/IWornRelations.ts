/** Relation field descriptors identifying cover wrappers and worn attachments by declaration kind. */
export interface IWornRelations {
  /** Declaration kind mapped to the field name referencing the underlying figure/body. */
  readonly coverField: Readonly<Record<string, string>>;

  /** Declaration kind mapped to the field name referencing the carrier/wearer. */
  readonly wearerField: Readonly<Record<string, string>>;
}
