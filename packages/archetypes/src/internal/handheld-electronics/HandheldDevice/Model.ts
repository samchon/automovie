import type { IKindModels } from "./IKindModels";
import type { Kind } from "./Kind";

/**
 * Compact camera, tablet configuration and radio battery labels accepted by
 * their own kinds.
 */
export type Model = IKindModels[Kind];
