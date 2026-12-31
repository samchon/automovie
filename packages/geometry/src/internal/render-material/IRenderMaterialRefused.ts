import type { IRenderMaterialCandidate } from "./IRenderMaterialCandidate";

/** A material id that is absent or declared with conflicting definitions. */
export interface IRenderMaterialRefused {
  success: false;

  /** Least declaring model in code-unit order, absent for a missing id. */
  readonly first?: IRenderMaterialCandidate;

  /** Why the id resolves to no single definition. */
  message: string;
}
