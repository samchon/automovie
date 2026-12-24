import type { AutoMovieArchetypeQuadrupedBody } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeQuadrupedEquipment } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedEquipment";
import type { AutoMovieArchetypeEquine } from "../../models/animals/equine/AutoMovieArchetypeEquine";

/**
 * The joints and sites of a four-legged animal that is not an equid: one joint
 * under each bone's id, the sites of its yoke, pack frame and collar
 * (`AutoMovieArchetypeQuadrupedEquipment.Affordance`), and those of a saddle, a
 * harness and other tack (`AutoMovieArchetypeEquine.TackAffordance`).
 */
export type CreateCohortQuadrupedAffordance =
  | AutoMovieArchetypeQuadrupedBody.Bone
  | AutoMovieArchetypeQuadrupedEquipment.Affordance
  | AutoMovieArchetypeEquine.TackAffordance;
