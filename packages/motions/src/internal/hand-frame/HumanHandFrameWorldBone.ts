import type { IAutoMovieResolvedBone } from "@automovie/interface";

import type { HumanWorldFrameKey } from "./HumanWorldFrameKey";

/** The position and rotation of one posed bone in world space. */
type WorldBone = Pick<IAutoMovieResolvedBone, HumanWorldFrameKey>;

export type { WorldBone as HumanHandFrameWorldBone };
