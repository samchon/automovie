import type { IAutoMovieFluidDomain } from "./IAutoMovieFluidDomain";
import type { IAutoMovieFluidState } from "./IAutoMovieFluidState";

/** Inputs to the deterministic sampling of decorative drops from a fluid snapshot. */
export namespace IAutoMovieSampleFluidDrops {
  /**
   * Borrowed emitter definitions and fluid snapshot for one sample of
   * decorative drops.
   *
   * Decorative particles do not change depths or volume ledgers. The supplied
   * state and domain must have matching ids; that check alone does not
   * establish state provenance, array layout or finite fields.
   *
   * Particle i has nominal birth i / rate and age time - i / rate. Its position
   * is `p0 + direction * speed * age - gravity * age² / 2 * y`, where p0 is the
   * emitter cell's free surface in the supplied current state, shared by all
   * its particles. Historical spawn heights are not reconstructed. Direction
   * normalizes the axis, adds seeded per-component jitter scaled by spread,
   * then normalizes again.
   *
   * Every living particle is returned, per emitter in declaration order and, for
   * representable indices, in increasing spawn order. How far a camera is does not
   * change them; what is too small to see is a matter of drawing.
   *
   * Throws for a mismatched state domain id. Caller-run domain admission remains
   * required; finite authored fields do not prove finite or safe spawn indices,
   * finite ballistic arithmetic, or a finite nonzero jitter norm. Those derived
   * values are not checked here.
   *
   * Sampling mutates neither input and retains no random stream. The returned
   * particle list and position objects are fresh; an empty emitter list
   * produces no particles.
   */
  export interface IProps {
    /**
     * Admitted grid, emitter definitions and gravity; the sampler borrows these
     * without advancing a fluid solve.
     */
    domain: IAutoMovieFluidDomain;

    /**
     * Same-domain depth snapshot and absolute time in seconds; all births use
     * this snapshot's nozzle height.
     */
    state: IAutoMovieFluidState;
  }
}
