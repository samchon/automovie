import type { IHumanGroupEdge } from "./IHumanGroupEdge";
import type { IHumanGroupSite } from "./IHumanGroupSite";

/** A group contact with its declaration order and both displayed sites. */
export interface IHumanGroupPlacedEdge extends IHumanGroupEdge {
  /** Declaration order within the group. */
  index: number;

  /** Displayed site of endpoint `a`. */
  aSite: IHumanGroupSite;

  /** Displayed site of endpoint `b`. */
  bSite: IHumanGroupSite;
}
