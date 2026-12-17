import type { IHumanPhaseWindowParams } from "./IHumanPhaseWindowParams";

/**
 * Injectable parameters for generating asymmetric arm-side and trunk-side G2
 * root-merge blend chords around the glenohumeral / axillary junction.
 *
 * Mathematical and anatomical basis:
 * - Evaluates a periodic circumferential base chord field `c_0(phi)` (mm)
 *   capturing the transition from the tight axillary recess to the broad
 *   deltoid convexity.
 * - Modulates the base chord field asymmetrically across two C2-windowed
 *   angular regions on `S^1`:
 *   1. Anterior axillary fold (`foldWindow`): expands trunk-side chords by
 *      `1 + trunkFoldExpansion * w_fold(phi)` to spread curvature gradually
 *      into the pectoralis major chest wall, while tightening arm-side chords
 *      by `1 - armFoldAttenuation * w_fold(phi)`.
 *   2. Upper-arm return (`returnWindow`): further attenuates arm-side chords
 *      by `1 - armReturnAttenuation * w_return(phi)` so the blend seats tightly
 *      against the proximal humerus without lifting into a shelf.
 *
 * Provisional limitation: base chords, angular window locations, and
 * modulation shares are `ESTIMATE` parameters calibrated on one experimental
 * specimen; future revisions should derive the fold windows from realized
 * pectoralis/latissimus axillary margins and local surface curvature.
 */
export interface IHumanArmRootChordsParams {
  /** Periodic base blend chords at equally spaced phases starting from anterior (`+u`), mm. */
  readonly baseChordsMm: readonly number[];
  /** Number of uniformly spaced output chord samples around `[0, 2pi)`. */
  readonly sampleCount: number;
  /** Periodic angular window centred on the anterior axillary fold. */
  readonly foldWindow: IHumanPhaseWindowParams;
  /** Periodic angular window centred on the upper-arm return past the fold. */
  readonly returnWindow: IHumanPhaseWindowParams;
  /**
   * Fractional arm-side chord reduction inside `foldWindow`.
   *
   * @minimum 0
   * @exclusiveMaximum 1
   */
  readonly armFoldAttenuation: number;
  /**
   * Fractional arm-side chord reduction inside `returnWindow`.
   *
   * @minimum 0
   * @exclusiveMaximum 1
   */
  readonly armReturnAttenuation: number;
  /** Fractional trunk-side chord expansion inside `foldWindow`, `>= 0`. */
  readonly trunkFoldExpansion: number;
}
