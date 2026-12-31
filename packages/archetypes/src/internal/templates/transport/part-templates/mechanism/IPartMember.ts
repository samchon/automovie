import type { IPartContact } from "./IPartContact";
import type { IPartJoint } from "./IPartJoint";
import type { IPartPlace } from "./IPartPlace";
import type { IPartRoad } from "./IPartRoad";
import type { IPartSolid } from "./IPartSolid";

/** One rigid body of a mechanism with all that is fixed to it. */
export interface IPartMember {
  /** The member that carries it. Absent, `body`. */
  readonly on?: string;

  /** Where a fixed member's local origin and axes stand on its carrier. */
  readonly mount?: IPartPlace;

  /** What lets it move. Absent, it is fixed. */
  readonly joint?: IPartJoint;

  /** Its solids by name. Absent, it is a bare moving frame. */
  readonly solids?: Readonly<Record<string, IPartSolid>>;

  /** Its public contacts, each of which is also a port of the same name. */
  readonly sites?: Readonly<Record<string, IPartContact>>;

  /** Its public mounting places. */
  readonly ports?: Readonly<Record<string, IPartPlace>>;

  /** The round surfaces by which it rolls as its joint turns, published as bands. */
  readonly treads?: Readonly<Record<string, IPartRoad>>;
}
