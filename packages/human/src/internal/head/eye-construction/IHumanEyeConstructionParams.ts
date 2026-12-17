import type { IHumanEyelidPortParams } from "../eyelid-port/IHumanEyelidPortParams";

/**
 * Injectable geometric parameters for constructing paired eye globes,
 * recessed orbital pockets, and their bilateral palpebral eyelid ports on top
 * of the biometric eye-globe profile (`AutoMovieHumanEyeGlobe`).
 *
 * Provisional representation: `globeDiameterMm` and `limbalWidthMm` scale the
 * biometric corneal-scleral shell, whereas the axial recession triplet
 * (`apexRecessionMm`, `equatorRecessionMm`, `posteriorRecessionMm`),
 * `visibleCapAdvanceMm` / `capBlendMm`, and uniform homothetic
 * `conjunctivalGapMm` are immature single-specimen seating approximations.
 * Future revisions should derive globe axial length, exophthalmometry, and
 * non-uniform superior/inferior conjunctival fornix clearance from cranial and
 * orbital anatomy.
 */
export interface IHumanEyeConstructionParams {
  /**
   * Transverse diameter of the seated eye globe in the head frame, mm.
   *
   * @exclusiveMinimum 0
   */
  readonly globeDiameterMm: number;
  /** Anterior axial recession of the corneal apex behind the scaled biometric profile, mm. */
  readonly apexRecessionMm: number;
  /** Shared axial recession at the globe equator behind the scaled biometric profile, mm. */
  readonly equatorRecessionMm: number;
  /** Posterior pole axial recession behind the scaled biometric profile, mm. */
  readonly posteriorRecessionMm: number;
  /**
   * Transitional limbal blend width before scaling to `globeDiameterMm`, mm.
   *
   * @exclusiveMinimum 0
   */
  readonly limbalWidthMm: number;
  /** Forward advance of the visible anterior cap over the buried globe, mm. */
  readonly visibleCapAdvanceMm: number;
  /**
   * Axial blend span over which `visibleCapAdvanceMm` eases in toward the apex, mm.
   *
   * @exclusiveMinimum 0
   */
  readonly capBlendMm: number;
  /**
   * Equatorial clearance between globe and orbital pocket wall, mm.
   *
   * @exclusiveMinimum 0
   */
  readonly conjunctivalGapMm: number;
  /** Bilateral palpebral-fissure port parameters joining the host head wall to each orbital pocket. */
  readonly eyelidPort: IHumanEyelidPortParams;
}
