import type { MirrorRow } from "./MirrorRow";

/** Where a reflection stands inside a declaration. */
export interface IMirrorWalk {
  /** The mirrored performer. What belongs to anyone else keeps its sides. */
  readonly performer: string;

  /** The signed fields of the enclosing part. */
  readonly row: MirrorRow;

  /**
   * Whether the enclosing coordinates are the performer's own. Coordinates of
   * the world or of a placed thing stay.
   */
  readonly local: boolean;
}
