import type { IRigPart } from "./IRigPart";
import type { IRigSolidPlace } from "./IRigSolidPlace";

/** The numbers of all parts of a rig that something names, by their namespace. */
export interface IRigNames {
  /** Links, sites and loose parts. */
  readonly frames: ReadonlyMap<string, IRigPart<"link" | "site" | "loose">>;

  /** Joints, shares and channels. */
  readonly coordinates: ReadonlyMap<string, IRigPart<"joint" | "share" | "channel">>;

  /** Ends. */
  readonly ends: ReadonlyMap<string, number>;

  /** Materials. */
  readonly materials: ReadonlyMap<string, number>;

  /** Solids. */
  readonly solids: ReadonlyMap<string, IRigSolidPlace>;
}
