/**
 * Injectable population anatomical priors for facial centres, orbital
 * boundaries, eyelid margin thickness, labial soft tissue, nasal wall
 * thickness, and mandibular hinge placement (millimetres and degrees).
 *
 * Basis and maturity:
 * - Fields sourced from published full-text biometric surveys (`Source`) are
 *   population means and carry cohort-specific bias (ancestry, age, sex,
 *   imaging modality).
 * - Fields marked provisional (`ESTIMATE` or abstract/snippet-only readings)
 *   must be treated as immature starting points pending full-text multi-subject
 *   calibration.
 */
export interface IHumanFacePriors {
  /** Mean soft-tissue thickness over upper/lower incisors behind stomion, mm (`Source`: Hona & Stephan 2024). */
  readonly lipMarginTissueMm: number;
  /** Modiolus lateral offset from cheilion, mm (provisional snippet reading, Korean adults). */
  readonly modiolusLateralMm: number;
  /** Modiolus inferior offset below cheilion, mm (provisional snippet reading, Korean adults). */
  readonly modiolusBelowMm: number;
  /** Bony orbital margin breadth, mm (`Source`: Van der Walt & Oettle 2025, CBCT). */
  readonly orbitBreadthMm: number;
  /** Bony orbital margin height, mm (`Source`: Van der Walt & Oettle 2025, CBCT). */
  readonly orbitHeightMm: number;
  /** Eyeball axial length, mm (`Source`: Van der Walt & Oettle 2025, CBCT). */
  readonly globeAxialMm: number;
  /** Hertel exophthalmometry corneal apex ahead of lateral orbital rim, mm (`Source`: Migliori & Gladstone 1984). */
  readonly hertelMm: number;
  /** Interpupillary breadth, mm (`Source`: ANSUR II women). */
  readonly interpupillaryMm: number;
  /** Labiomental sulcus depth behind labrale inferius–pogonion chord, mm (`Source`: Legan & Burstone 1980 via Naini et al. 2017). */
  readonly labiomentalDepthMm: number;
  /** Upper eyelid free-margin anterior-posterior thickness from ciliary edge to mucocutaneous junction, mm (`Source`: Hykin & Bron 1992 via Zhu et al. 2022). */
  readonly lidMarginUpperMm: number;
  /** Lower eyelid free-margin anterior-posterior thickness, mm (`Source`: Hykin & Bron 1992 via Zhu et al. 2022). */
  readonly lidMarginLowerMm: number;
  /** Full upper-eyelid thickness above upper tarsal border in primary gaze, mm (`Source`: Surve et al. 2018 UBM). */
  readonly upperLidThicknessMm: number;
  /** Female nasal alar wall thickness, mm (`Source`: Ozkul et al. 2013, abstract). */
  readonly alarWallFemaleMm: number;
  /** Male nasal alar wall thickness, mm (`Source`: Ozkul et al. 2013, abstract). */
  readonly alarWallMaleMm: number;
  /** Beyron arbitrary mandibular hinge offset anterior to tragus posterior margin, mm (`Source`: PMC11566610, PMC10502393). */
  readonly beyronMm: number;
  /** Mandibular rotation at maximal opening, degrees (provisional snippet reading). */
  readonly jawOpeningDeg: number;
}
