/** High- or low-detail selection carried by a template declaration. */
export interface IDetailOptions {
  /** Omission keeps the original part surfaces. */
  readonly detail?: "low" | "high";
}
