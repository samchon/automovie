import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { IPartContact } from "../mechanism/IPartContact";
import type { IPartMember } from "../mechanism/IPartMember";
import type { IPartSolid } from "../mechanism/IPartSolid";

/** One outfit of a ship, such as its rowers' benches with their oars, or its masts with their sails. */
export interface IShipOutfit {
  /** Fittings repeated by the compiler in the ship's frame. */
  readonly groups?: readonly IAutoMoviePartAssembly.IGroup[];

  /** What is fixed to the hull. */
  readonly solids: Readonly<Record<string, IPartSolid>>;

  /** The contacts on the hull. */
  readonly sites: Readonly<Record<string, IPartContact>>;

  /** What moves against the hull. */
  readonly members: Readonly<Record<string, IPartMember>>;

  /** Names of port and starboard of each mirrored pair of joints and sites. */
  readonly pairs: readonly (readonly [string, string])[];
}
