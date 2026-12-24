import type { IAutoMovieFluidDomain } from "./IAutoMovieFluidDomain";

/** Typed fluid-domain admission request for the engine validator. */
export namespace IAutoMovieValidateFluidDomain {
  /**
   * Domain whose lattice, reference-depth Courant condition and
   * declared flows are to be inspected.
   *
   * For a structurally typed domain, checks schema/id, safe positive grid
   * counts, authored scalars, per-cell array lengths/values,
   * boundary vocabulary, nonsolid source/drain/emitter sites, activity windows
   * and sibling identities. Initial depths must lie in [0, referenceDepth], and
   * solid cells must start dry. Violations retain field paths and authored
   * values; inputs are not modified.
   *
   * The Courant comparison runs only when its five authored inputs are finite
   * and positive. A computed value above one, including Infinity, is refused at
   * `solver.fixedStepDuration`. Admission also does not bound finite area,
   * damping, clock, flow accumulation or drop-index products, and later fluid
   * depth may exceed referenceDepth. It does not certify every derived
   * solver/surface/drop result or perform general unknown-object shape
   * admission.
   */
  export interface IProps {
    /**
     * Structurally present domain to inspect without mutation; malformed
     * containers can throw, while semantic defects become path-addressed
     * violations.
     */
    domain: IAutoMovieFluidDomain;
  }
}
