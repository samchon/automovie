import type { IAutoMovieMotionHumanPartLookAt } from "@automovie/interface";

import type { ReadyInstant } from "./ReadyInstant";

/** The watched point and how the gaze follows it. */
export type ReadyWatch = Pick<IAutoMovieMotionHumanPartLookAt<ReadyInstant>["props"], "target" | "track">;
