import type { AutoMovieArchetypeQuadrupedEquipment } from "../../animals/domestic/AutoMovieArchetypeQuadrupedEquipment";
import type { IDeclareQuadrupedBodyProps } from "../quadruped-anatomy/IDeclareQuadrupedBodyProps";

/** What decides the yoke and the pack frame on one animal. */
export interface IDeclareQuadrupedEquipmentProps extends Pick<
  IDeclareQuadrupedBodyProps,
  "body" | "withers" | "girth"
> {
  /** The authored yoke and pack frame. */
  params: AutoMovieArchetypeQuadrupedEquipment.IParams;

  /** A camel's hump on the median plane, which a pack's crossbars pass over. */
  hump?: Readonly<{
    /** Its centre above the floor, metres. */
    y: number;

    /** Its centre ahead of the trunk's middle, metres. */
    z: number;

    /** Its radius, metres. */
    radius: number;
  }>;
}
