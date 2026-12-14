import type { IXpbdJointRelation } from "./IXpbdJointRelation";

/**
 * A joint's placing of its child from its parent's present pose.
 */
export type XpbdJointPlace = (
  before: IXpbdJointRelation,
  changes: readonly number[],
) => void;
