import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/domestic/AutoMovieArchetypeQuadrupedGait";
import { createEquineGaitTable } from "./createEquineGaitTable";

/**
 * The horse's gait table: walk to trot at `FROUDE`, trot to canter at
 * `GALLOP` for the horse's mass, and canter to gallop at the middle of the
 * two gaits' overlapping measured ranges, provisional for want of a measured
 * change. Passage and piaffe are explicit-only and collected out of the trot.
 * Passage lands each hind 0.03 of a stride before its diagonal fore, the 30
 * ms positive diagonal advanced placement over a stride near one second
 * (Weishaupt et al. 2009 and Holmström et al. 1994, as Clayton and Hobbs 2019
 * report them); piaffe lands the diagonals together, the limb phase 0.5 of
 * the Olympic horses in Clayton 1997. The rein-back, explicit-only and the
 * table's backward gait, lands each diagonal pair together, the rearward
 * two-beat without suspension of the FEI Dressage Judging Manual (2024), on
 * the walk's clock rows and carriage: provisional, as no measured rein-back
 * clock was found. Nine horses walking backward in hand (Jobst, Zsoldos and
 * Licka, Vet J 306:106202, 2024) placed their hooves wider of the midline and
 * moved the trunk through a larger vertical range than walking forward.
 */
export const EQUINE_GAIT_TABLE: AutoMovieArchetypeQuadrupedGait.ITable =
  createEquineGaitTable();
