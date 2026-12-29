import { EnvironmentFault } from "./EnvironmentFault";
import type { IRidingPlaceNode } from "./IRidingPlaceNode";

/** Topologically ordered riding-place tree together with any detected dependency cycles (#8811). */
export interface IRidingPlaceTree {
  /** Acyclic places in parent-before-child evaluation order. */
  readonly order: readonly IRidingPlaceNode[];
  /** Detected cycles, each listing all participating place identifiers in cycle order. */
  readonly cycles: readonly (readonly string[])[];
  /** Findings emitted for cycles or missing parents while keeping outside places intact. */
  readonly faults: readonly EnvironmentFault[];
}
