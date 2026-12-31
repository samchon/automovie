import type { AutoMovieArchetypeQuadrupedBody } from "../../../../templates/animals/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeQuadrupedEquipment } from "../../../../templates/animals/AutoMovieArchetypeQuadrupedEquipment";
import type { AutoMovieArchetypeEquid } from "../support/AutoMovieArchetypeEquid";

/**
 * The joints and sites of a four-legged animal that is not an equid: one joint
 * under each bone's id, the sites of its yoke, pack frame and collar
 * (`AutoMovieArchetypeQuadrupedEquipment.Affordance`), and those of a saddle, a
 * harness and other tack (`AutoMovieArchetypeEquid.TackAffordance`).
 */
export type CreateCohortQuadrupedAffordance =
  | AutoMovieArchetypeQuadrupedBody.Bone
  | AutoMovieArchetypeQuadrupedEquipment.Affordance
  | AutoMovieArchetypeEquid.TackAffordance;
