import type { MatterKind } from "../primitives/matter/MatterKind";

/** How an oar in its lock is made when its author states none. */
export interface IOarBuild {
  /** The wood of the loom, the grip and the blade. */
  readonly material: MatterKind;
  /** Whether a keeper closes the horns over the loom. */
  readonly lockClosed: boolean;
}
