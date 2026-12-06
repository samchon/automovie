import type { IPlanned } from "./IPlanned";

/**
 * A moved link and its tracks in time order.
 */
export interface IMoved<Link extends string> {
  link: Link;
  list: IPlanned[];
}
