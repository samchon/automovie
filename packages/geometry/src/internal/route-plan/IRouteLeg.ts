import type { IRouteBreach } from "./IRouteBreach";
import type { IRouteStand } from "./IRouteStand";

/** A piece that was tried from a stand. */
export interface IRouteLeg {
  /** Where the body stands at its end. */
  readonly to: IRouteStand;
  /** Least distance to a solid that was read along it, metres. */
  readonly room: number;
  /** The worst thing missed along it, or null where nothing is. */
  readonly breach: IRouteBreach | null;
}
