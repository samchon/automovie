import { AutoMovieCoreSwivelJointReadings } from "@automovie/core";

import type { IArc } from "./IArc";

/** An axis's share, from the branch's reading of it. */
export type ITerm = (read: AutoMovieCoreSwivelJointReadings.IRead) => IArc;
