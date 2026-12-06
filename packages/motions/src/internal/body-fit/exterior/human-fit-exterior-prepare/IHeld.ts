import type { IHeldGroup } from "./IHeldGroup";
import type { IHeldMember } from "./IHeldMember";

/**
 * Contact declarations, one member a moving bone and a material shape.
 */
export interface IHeld {
  groups: IHeldGroup[];
  members: IHeldMember[];
}
