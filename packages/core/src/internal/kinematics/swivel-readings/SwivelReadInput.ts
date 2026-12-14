import type { ILegacyMiddleSwivelRead } from "./ILegacyMiddleSwivelRead";
import type { ILegacyOuterSwivelRead } from "./ILegacyOuterSwivelRead";
import type { ISwivelJointRead } from "./ISwivelJointRead";

export type SwivelReadInput = ISwivelJointRead | ILegacyMiddleSwivelRead | ILegacyOuterSwivelRead;
