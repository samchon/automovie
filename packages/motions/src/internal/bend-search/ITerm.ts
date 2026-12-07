import { AutoMovieEngineSwivelJointReadings } from "@automovie/engine";

import type { IArc } from "./IArc";

/** An axis's share, from the branch's reading of it. */
export type ITerm = (read: AutoMovieEngineSwivelJointReadings.IRead) => IArc;
