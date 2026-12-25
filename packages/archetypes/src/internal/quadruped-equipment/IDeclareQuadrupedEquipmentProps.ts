import type { AutoMovieArchetypeQuadrupedEquipment } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedEquipment";

/** What decides the yoke and the pack frame on one animal. */
export interface IDeclareQuadrupedEquipmentProps {
  /** The authored yoke and pack frame. */
  params: AutoMovieArchetypeQuadrupedEquipment.IParams;

  /** Ids of the animal's humps, which a pack's crossbars pass over. */
  humps?: readonly string[];
}
