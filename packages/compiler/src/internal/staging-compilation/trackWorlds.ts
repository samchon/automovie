import type { IAutoMovieResolvedFrameDerived, IAutoMovieResolvedStaging, IAutoMovieStagingResult } from "@automovie/interface";
import type { AutoMovieKinematicsFrameReading, AutoMovieKinematicsStretchOrder } from "@automovie/kinematics";

import type { ITimed } from "./ITimed";
import type { ITouch } from "./ITouch";
import type { IWorld } from "./IWorld";
import type { IWorlds } from "./IWorlds";
import { groundTracks } from "./groundTracks";
import { isSameFrame } from "./isSameFrame";
import { leadsOfRolling } from "./leadsOfRolling";
import { listBaseReads } from "./listBaseReads";
import { plainStaging } from "./plainStaging";
import { playWithout } from "./playWithout";
import { restageTimed } from "./restageTimed";
import { stagingFinding } from "./stagingFinding";
import { trackFrame } from "./trackFrame";

/**
 * Write every frame of a staging that is read from another movement than its own, before the
 * first of its bodies is worked on.
 *
 * Those without some statements come first, because a stated way may lie in one. Where such a
 * movement cannot be played, its frames are read from the movement that asks, and that is told
 * where they are read.
 *
 * @param declared The staging at its seconds, before any contact has got its place.
 * @returns The staging with its tracks. It is another one only where a frame is read from it instead.
 */
export function trackWorlds(declared: ITimed, worlds: IWorlds): IAutoMovieStagingResult<ITimed> {
  const { tell } = declared.passes;
  const tracks: AutoMovieKinematicsFrameReading.ITrack[] = [];
  const lost: IAutoMovieResolvedFrameDerived[] = [];
  for (const read of listBaseReads(declared)) {
    const { rule, statements } = read.frame;
    if (rule.type !== "base" || rule.without === undefined) continue;
    const world: IAutoMovieStagingResult<IWorld> = playWithout(declared, statements, worlds);
    if (world.success) {
      const track: AutoMovieKinematicsFrameReading.ITrack | null = trackFrame(world.value, read, tell);
      if (track !== null) tracks.push(track);
      // @todo Find the touches of that movement for itself.
      const kept: ITouch | undefined = declared.touches?.find(({ meeting, second }) => second <= read.interval.end && !statements.includes(meeting) && !worlds.silent.has(meeting));
      if (kept !== undefined)
        tell(
          stagingFinding({
            kind: "uncalculated",
            severity: "warning",
            segments: read.segments,
            value: rule.without.join(", "),
            expected: "The touches of the movement without these statements",
            reason: `Without ${rule.without.join(", ")} the bodies may touch elsewhere or not at all. The frame counts with the touch at ${kept.second} s of the whole staging.`,
            fix: "State the contact with its moment, so that it does not depend on what is left out.",
          }),
        );
      continue;
    }
    lost.push(read.frame);
    const names: string = rule.without.join(", ");
    tell(
      stagingFinding({
        // What stops that movement is what is wrong with the frame.
        kind: world.errors[0]!.kind,
        segments: read.segments,
        value: names,
        expected: "A movement without these statements",
        reason: `Without ${names} no movement comes out: ${world.errors.map(({ reason }) => reason).join(" ")} The frame is read from the movement that is played.`,
        fix: "State what the bodies do without these statements, or leave out fewer of them.",
      }),
    );
  }
  const asked: IAutoMovieStagingResult<ITimed> = readHere(declared, lost);
  if (!asked.success) return asked;
  const timed: ITimed = { ...asked.value, tracks };
  return { success: true, value: { ...timed, tracks: [...tracks, ...groundTracks(timed)] } };
}

/** Read some frames from the movement itself. Who reads one then waits for its bodies. */
function readHere(timed: ITimed, frames: readonly IAutoMovieResolvedFrameDerived[]): IAutoMovieStagingResult<ITimed> {
  if (frames.length === 0) return { success: true, value: timed };
  const staging: IAutoMovieResolvedStaging = plainStaging(timed.staging, (frame) => frames.some((one) => isSameFrame(one, frame)));
  const restaged: IAutoMovieStagingResult<ITimed> = restageTimed(timed, staging);
  if (!restaged.success) return restaged;
  const { begin, open, hurried, told } = timed;
  const { passes, schedule, reads } = restaged.value;
  // Here the second of a contact may still be looked for.
  const steps: IAutoMovieStagingResult<readonly AutoMovieKinematicsStretchOrder.IStep[]> = passes.orderStretches({
    staging, schedule, reads, open: open.map((one) => one.open), ...(begin === 0 ? {} : { begin }),
  });
  if (!steps.success) return steps;
  const ordered: ITimed = { ...restaged.value, steps: steps.value, open, hurried, told };
  return { success: true, value: { ...ordered, rolling: leadsOfRolling(ordered) } };
}
