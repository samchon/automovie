import type { AutoMovieArchetypeQuadrupedBody } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeQuadrupedEquipment } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedEquipment";

/**
 * The joints and sites of a four-legged animal that is not an equid: one joint
 * under each bone's id, and the tack's sites
 * (`AutoMovieArchetypeQuadrupedEquipment.Affordance`).
 */
export type CreateCohortQuadrupedAffordance =
  | AutoMovieArchetypeQuadrupedBody.Bone
  | AutoMovieArchetypeQuadrupedEquipment.Affordance;
