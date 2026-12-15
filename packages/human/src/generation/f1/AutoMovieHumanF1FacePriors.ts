import { HUMAN_FACE_PRIORS_PUBLISHED } from "../../internal/head/face-priors/HUMAN_FACE_PRIORS_PUBLISHED";
import type { IHumanFacePriors } from "../../internal/head/face-priors/IHumanFacePriors";

/**
 * Published population anatomical priors for facial centres, orbital
 * boundaries, eyelid margin thickness, labial soft tissue, nasal wall
 * thickness, and mandibular hinge placement (millimetres and degrees).
 *
 * Delegates directly to {@link HUMAN_FACE_PRIORS_PUBLISHED} (`IHumanFacePriors`).
 * Every constant carries literature provenance (`Source`) or provisional
 * single-cohort status; none is read from any experimental specimen.
 */
export namespace AutoMovieHumanF1FacePriors {
  /** Injectable population facial priors contract. */
  export type IPriors = IHumanFacePriors;

  /** Full published population facial priors preset. */
  export const PUBLISHED: IHumanFacePriors = HUMAN_FACE_PRIORS_PUBLISHED;

  /** Soft tissue over upper/lower incisors behind stomion, mm (`Source`: Hona & Stephan 2024). */
  export const LIP_MARGIN_TISSUE_MM: number =
    HUMAN_FACE_PRIORS_PUBLISHED.lipMarginTissueMm;

  /** Modiolus lateral offset from mouth angle, mm (provisional Korean snippet reading). */
  export const MODIOLUS_LATERAL_MM: number =
    HUMAN_FACE_PRIORS_PUBLISHED.modiolusLateralMm;

  /** Modiolus inferior offset below mouth angle, mm (provisional Korean snippet reading). */
  export const MODIOLUS_BELOW_MM: number =
    HUMAN_FACE_PRIORS_PUBLISHED.modiolusBelowMm;

  /** Bony orbital margin breadth, mm (`Source`: Van der Walt & Oettle 2025). */
  export const ORBIT_BREADTH_MM: number =
    HUMAN_FACE_PRIORS_PUBLISHED.orbitBreadthMm;

  /** Bony orbital margin height, mm (`Source`: Van der Walt & Oettle 2025). */
  export const ORBIT_HEIGHT_MM: number =
    HUMAN_FACE_PRIORS_PUBLISHED.orbitHeightMm;

  /** Eyeball axial length, mm (`Source`: Van der Walt & Oettle 2025). */
  export const GLOBE_AXIAL_MM: number =
    HUMAN_FACE_PRIORS_PUBLISHED.globeAxialMm;

  /** Hertel exophthalmometry corneal apex ahead of lateral orbital rim, mm (`Source`: Migliori & Gladstone 1984). */
  export const HERTEL_MM: number = HUMAN_FACE_PRIORS_PUBLISHED.hertelMm;

  /** Interpupillary breadth, mm (`Source`: ANSUR II women). */
  export const INTERPUPILLARY_MM: number =
    HUMAN_FACE_PRIORS_PUBLISHED.interpupillaryMm;

  /** Labiomental sulcus depth behind labrale inferius–pogonion line, mm (`Source`: Legan & Burstone 1980 via Naini et al. 2017). */
  export const LABIOMENTAL_DEPTH_MM: number =
    HUMAN_FACE_PRIORS_PUBLISHED.labiomentalDepthMm;

  /** Upper eyelid free-margin anterior-posterior thickness, mm (`Source`: Hykin & Bron 1992 via Zhu et al. 2022). */
  export const LID_MARGIN_UPPER_MM: number =
    HUMAN_FACE_PRIORS_PUBLISHED.lidMarginUpperMm;

  /** Lower eyelid free-margin anterior-posterior thickness, mm (`Source`: Hykin & Bron 1992 via Zhu et al. 2022). */
  export const LID_MARGIN_LOWER_MM: number =
    HUMAN_FACE_PRIORS_PUBLISHED.lidMarginLowerMm;

  /** Full upper-eyelid thickness over the tarsus in primary gaze, mm (`Source`: Surve et al. 2018). */
  export const UPPER_LID_MM: number =
    HUMAN_FACE_PRIORS_PUBLISHED.upperLidThicknessMm;

  /** Female nasal alar wall thickness, mm (`Source`: Ozkul et al. 2013, abstract). */
  export const ALAR_WALL_FEMALE_MM: number =
    HUMAN_FACE_PRIORS_PUBLISHED.alarWallFemaleMm;

  /** Male nasal alar wall thickness, mm (`Source`: Ozkul et al. 2013, abstract). */
  export const ALAR_WALL_MALE_MM: number =
    HUMAN_FACE_PRIORS_PUBLISHED.alarWallMaleMm;

  /** Beyron arbitrary mandibular hinge offset anterior to posterior tragus margin, mm (`Source`: PMC11566610, PMC10502393). */
  export const BEYRON_MM: number = HUMAN_FACE_PRIORS_PUBLISHED.beyronMm;

  /** Mandibular rotation at full opening, degrees (provisional snippet reading). */
  export const JAW_OPENING_DEG: number =
    HUMAN_FACE_PRIORS_PUBLISHED.jawOpeningDeg;
}
