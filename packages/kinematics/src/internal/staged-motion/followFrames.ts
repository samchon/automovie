import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedFrame,
  IAutoMovieStagedMotion,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { relationsAt } from "../motion-measuring/relationsAt";
import type { FramePlacer } from "./FramePlacer";
import type { ILooseTrack } from "./ILooseTrack";
import type { IPlayback } from "./IPlayback";
import { liveParts } from "./liveParts";
import { markChains } from "./markChains";
import { placeTracks } from "./placeTracks";
import { playMoment } from "./playMoment";
import { prepareStagedMotion } from "./prepareStagedMotion";
import { stagedFinding } from "./stagedFinding";
import { trackLoose } from "./trackLoose";
import { tryBodies } from "./tryBodies";

/**
 * Prepare the placing of some frames in a sound motion.
 *
 * Only the links below them are computed. A frame that stays from another moment is placed
 * there once and is a constant from then on.
 *
 * @param producer Name of the service that asks.
 * @param seconds The second of each moment that a frame can name, `null` for one that never
 *   comes.
 * @param paths The place of each frame in what was asked.
 */
export function followFrames(
  producer: string,
  motion: IAutoMovieStagedMotion,
  frames: readonly IAutoMovieResolvedFrame[],
  seconds: readonly (number | null)[],
  paths: readonly (readonly (string | number)[])[],
): IAutoMovieStagingResult<FramePlacer> {
  const wants = markChains(motion, frames);
  const playback: IPlayback = prepareStagedMotion(motion, motion.bodies.map((_, number) => wants.has(number)), wants);
  const refused = tryBodies(playback);
  if (refused) return refused;

  const kept: Map<IAutoMovieResolvedFrame, AutoMovieKinematicsFrameReading.IKept> = new Map();
  const parts: readonly (readonly IAutoMovieResolvedFrame[])[] = frames.map(liveParts);
  for (const [index, own] of parts.entries())
    for (const frame of own) {
      if (frame.type !== "derived" || frame.rule.type !== "held" || kept.has(frame)) continue;
      const second: number | null = seconds[frame.moment]!;
      const before = followFrames(producer, motion, frame.of, seconds, [paths[index]!]);
      if (!before.success) return before;
      const placed = second === null ? null : before.value(second, "right")[0]!;
      if (!placed) {
        const reason: string = second === null ? "A frame stays where it is at a moment that never comes." : `A frame stays where it is at ${second} s, and it has no place there.`;
        return {
          success: false, value: null,
          errors: [stagedFinding(producer, {
            kind: "reference", segments: [...paths[index]!], value: second, expected: "A moment at which the frame has a place", reason,
            fix: "Name a moment at which its bodies exist and the frame has one answer.",
          })],
        };
      }
      kept.set(frame, { frame, at: placed.at });
    }

  const every: readonly IAutoMovieResolvedFrame[] = parts.flat();
  const tracks: readonly ILooseTrack[] = trackLoose(playback, every);
  const weighs: boolean = every.some((one) => one.type === "derived" && one.rule.type === "mass");
  const open = (second: number, side: AutoMovieCompilerSide) => {
    const played = playMoment(playback, second, side, true);
    const scene: Omit<AutoMovieKinematicsFrameReading.IProps, "frames"> = {
      bodies: motion.bodies, relations: weighs ? relationsAt(motion, played.second, played.side) : [], loose: placeTracks(tracks, played),
      links: motion.bodies.map((_, number) => played.bodies.get(number)?.links ?? null), bases: null, kept: [...kept.values()],
    };
    return (asked: readonly IAutoMovieResolvedFrame[]) => AutoMovieKinematicsFrameReading.place({ ...scene, frames: asked });
  };

  // A frame that lacks a place at one moment is told by a reading. Whatever refuses it at every moment is told here.
  const first = open(motion.interval.start, "right");
  for (const [index, own] of parts.entries())
    for (const frame of own) {
      const tried = first([frame]);
      if (!tried.success && tried.errors.some(({ kind }) => kind !== "missing"))
        return { ...tried, errors: tried.errors.map((error) => ({ ...error, segments: [...paths[index]!] })) };
    }

  return {
    success: true,
    value: (second, side) => {
      const place = open(second, side);
      const whole = place(frames);
      if (whole.success) return whole.value.map(({ at, velocity }) => ({ at, velocity: velocity! }));
      return frames.map((frame) => {
        const alone = place([frame]);
        if (alone.success) return { at: alone.value[0]!.at, velocity: alone.value[0]!.velocity! };
        const other = alone.errors.find(({ kind }) => kind !== "missing");
        if (other) throw new Error(other.reason);
        return null;
      });
    },
  };
}
