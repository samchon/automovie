import type { IAutoMovieStagingResult } from "@automovie/interface";
import type { AutoMovieKinematicsFrameReading } from "@automovie/kinematics";

import type { IBaseRead } from "./IBaseRead";
import type { ITimed } from "./ITimed";
import type { IWorld } from "./IWorld";
import { groundMovement } from "./groundMovement";
import { listBaseReads } from "./listBaseReads";
import { tellAt } from "./tellAt";
import { trackFrame } from "./trackFrame";

/**
 * Write every frame that is where the bases, the ways and the additions alone would have it.
 *
 * The movement that they are read from is laid only when a frame asks for it. When it cannot be
 * laid, that is told where the first of them is read, and what reads one is untested.
 *
 * @param declared The staging at its seconds, before any contact has got its place.
 */
export function groundTracks(
  declared: ITimed,
): readonly AutoMovieKinematicsFrameReading.ITrack[] {
  const { tell } = declared.passes;
  const reads: readonly IBaseRead[] = listBaseReads(declared).filter(
    ({ frame: { rule } }) => rule.type === "base" && rule.without === undefined,
  );
  if (reads.length === 0) return [];
  const ground: IAutoMovieStagingResult<IWorld> = groundMovement(declared);
  if (!ground.success) {
    ground.errors.forEach(tellAt({ tell }, reads[0]!.segments));
    return [];
  }
  return reads.flatMap((read) => trackFrame(ground.value, read, tell) ?? []);
}
