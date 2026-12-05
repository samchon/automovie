import type { ArticulatedRotation } from "./ArticulatedRotation";
import type { IArticulatedMotion } from "./IArticulatedMotion";

/** A link's joint motion from its spherical angles or its one-axis travel. */
export type IArticulatedMove = (
  rotation: ArticulatedRotation | undefined,
  travel: number | undefined,
) => IArticulatedMotion;
