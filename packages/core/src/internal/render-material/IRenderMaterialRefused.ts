/** A material id that is absent or declared with conflicting definitions. */
export interface IRenderMaterialRefused {
  success: false;

  /** Why the id resolves to no single definition. */
  message: string;
}
