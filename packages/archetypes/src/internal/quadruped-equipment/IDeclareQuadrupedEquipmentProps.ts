import type { AutoMovieArchetypeQuadrupedEquipment } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedEquipment";
import type { IDeclareQuadrupedBodyProps } from "../quadruped-anatomy/IDeclareQuadrupedBodyProps";

/** What decides the yoke and the pack frame on one animal. */
export interface IDeclareQuadrupedEquipmentProps extends Pick<
  IDeclareQuadrupedBodyProps,
  "body" | "withers" | "girth"
> {
  /** The authored yoke and pack frame. */
  params: AutoMovieArchetypeQuadrupedEquipment.IParams;

  /** Id of a camel's hump, which a pack's crossbars pass over. */
  hump?: string;
}
