import type { IAutoMovieResolvedFrame } from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { holdingRelations } from "../statement-measuring/holdingRelations";
import { readsMass } from "./readsMass";

/** List the relations that hold at a second when one of some frames lies on a common mass, and none otherwise. */
export function carriedRelations(
  { staging, schedule }: Pick<AutoMovieKinematicsBaseChecking.IProps, "staging" | "schedule">,
  frames: readonly IAutoMovieResolvedFrame[],
  second: number,
): readonly AutoMovieKinematicsFrameReading.IRelation[] {
  return frames.some(readsMass)
    ? holdingRelations(staging, schedule.seconds, second, "right")
    : [];
}
