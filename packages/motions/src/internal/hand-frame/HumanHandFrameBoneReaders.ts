import type {
  HumanHandFrameWorldBone as WorldBone,
} from "./HumanHandFrameWorldBone";

/** World hand and digit frames at their canonical bone slots. */
type Bones = readonly (WorldBone | undefined)[];

export type { Bones as HumanHandFrameBoneReaders };
