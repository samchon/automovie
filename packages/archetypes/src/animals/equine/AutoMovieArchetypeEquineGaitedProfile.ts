import { GAITED_COHORT_HEIGHT } from "../../internal/equine-animation-data/GAITED_COHORT_HEIGHT";
import { shapeEquineGaitedProfileArchetype } from "../../internal/equine-animation-data/shapeEquineGaitedProfileArchetype";
import { tableEquineGaitedProfileArchetype } from "../../internal/equine-animation-data/tableEquineGaitedProfileArchetype";
import { type AutoMovieArchetypeEquine } from "./AutoMovieArchetypeEquine";
import type { AutoMovieArchetypeQuadrupedGait } from "../domestic/AutoMovieArchetypeQuadrupedGait";

/**
 * The ambling breeds' extra gaits, each a four-beat lateral-sequence stepping
 * gait a horse takes only when its breed declares it: the Tennessee Walking
 * Horse's running walk, the racking horse's rack, the Missouri Fox Trotter's
 * fox trot, the Peruvian Paso's paso llano and the Paso Fino's paso corto.
 *
 * Source for the measured clocks: "Laterally Coordinated Gaits in the Modern
 * Horse (Equus ferus caballus)", IntechOpen chapter 83285
 * (https://www.intechopen.com/chapters/83285), its text, Table 3 and
 * supplementary Tables S2 and S7, which also summarise the literature
 * (Nicodemus and Clayton 2003, Appl Anim Behav Sci 80:133, among others). A
 * footfall's phase follows the lateral advanced placement L, the share of a
 * stride by which each hind lands before its own side's fore: the left hind at
 * 1 - L, the right fore at one half and the right hind at one half less L, from
 * the left fore's landing.
 */
export namespace AutoMovieArchetypeEquineGaitedProfile {
  /** The ambling breeds. */
  export type Breed =
    | "walking"
    | "racking"
    | "foxTrotter"
    | "peruvian"
    | "pasoFino";

  /** The breeds, each also a horse's `breed` option. */
  export const BREEDS: readonly Breed[] = [
    "walking",
    "racking",
    "foxTrotter",
    "peruvian",
    "pasoFino",
  ];

  /**
   * Give the horse the gaited cohort's height band and names and the breed's
   * gaits (`table`); the body, girth and mass laws stay the horse's.
   *
   * @param base The ordinary horse's profile.
   * @param breed The gaited breed.
   * @returns The gaited profile.
   */
  export function shape(
    base: AutoMovieArchetypeEquine.IProfile,
    breed: Breed,
  ): AutoMovieArchetypeEquine.IProfile {
    return shapeEquineGaitedProfileArchetype(base, breed);
  }

  /**
   * The gaited cohorts' height at the withers, metres: 1.52 m (15 hands), the
   * middle of these breeds' usual 1.42 to 1.63 m, standing for the unreported
   * heights of the measured horses; provisional. Their clocks are reduced to
   * `AutoMovieArchetypeEquineGait.REFERENCE` by the table's own dynamic
   * similarity.
   */
  export const COHORT: number = GAITED_COHORT_HEIGHT;

  /**
   * A breed's table: the ordinary horse's, with its ambling gait explicit-only.
   *
   * @param breed The breed.
   * @returns The table.
   */
  export function table(breed: Breed): AutoMovieArchetypeQuadrupedGait.ITable {
    return tableEquineGaitedProfileArchetype(breed);
  }
}
