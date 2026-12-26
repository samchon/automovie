import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameDerived,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { bodiesOfFrame } from "../frame-owners/bodiesOfFrame";
import { delayedSecond } from "../frame-reading/delayedSecond";
import { firstExistence } from "../frame-reading/firstExistence";
import { holdLines } from "../frame-reading/holdLines";
import { relationsAt } from "../motion-measuring/relationsAt";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { FramePlacer } from "./FramePlacer";
import type { ILooseTrack } from "./ILooseTrack";
import type { IPlayback } from "./IPlayback";
import { liveParts } from "./liveParts";
import { markChains } from "./markChains";
import { motionFromStart } from "./motionFromStart";
import { placeTracks } from "./placeTracks";
import { playMoment } from "./playMoment";
import { prepareStagedMotion } from "./prepareStagedMotion";
import { stagedFinding } from "./stagedFinding";
import { trackLoose } from "./trackLoose";

/**
 * Prepare the placing of some frames in a sound motion.
 *
 * Only the links below them are computed. A frame that stays from another moment is placed
 * there once, as the bodies come to that moment, and is a constant from then on. One with a delay is followed by itself and read that
 * long before. One that cannot be placed is told once and has
 * no place at any second, and all others are followed.
 *
 * @param producer Name of the service that asks.
 * @param frames The frames, `null` for one that could not be read.
 * @param seconds The second of each moment that a frame can name, `null` for one that never
 *   comes.
 * @param paths The place of each frame in what was asked.
 * @param tolerance Greatest error of a length, metres.
 * @param told What is wrong with a frame, or was assumed for it, is added here.
 */
export function followFrames(
  producer: string,
  motion: IAutoMovieStagedMotion,
  frames: readonly (IAutoMovieResolvedFrame | null)[],
  seconds: readonly (number | null)[],
  paths: readonly (readonly (string | number)[])[],
  tolerance: number,
  told: StagedFinding[],
): FramePlacer {
  const wants = markChains(
    motion,
    frames.filter((frame) => frame !== null),
  );
  const playback: IPlayback = prepareStagedMotion(
    motion,
    motion.bodies.map((_, number) => wants.has(number)),
    wants,
  );
  told.push(...playback.findings);

  const kept: Map<IAutoMovieResolvedFrame, AutoMovieKinematicsFrameReading.IKept> = new Map();
  const late: Map<IAutoMovieResolvedFrameDerived, FramePlacer> = new Map();
  const lost: Set<number> = new Set();
  const placeOf = (
    { of }: IAutoMovieResolvedFrameDerived,
    index: number,
    from: IAutoMovieStagedMotion = motion,
  ): FramePlacer =>
    followFrames(producer, from, of, seconds, [paths[index]!], tolerance, told);
  const firstOf = firstExistence(motion);
  const parts: readonly (readonly IAutoMovieResolvedFrame[])[] = frames.map(
    (frame) => (frame ? liveParts(frame) : []),
  );
  for (const [index, own] of parts.entries()) {
    if (own.length === 0) lost.add(index);
    for (const frame of own) {
      if (
        frame.type === "derived" &&
        frame.rule.type === "delayed" &&
        !late.has(frame)
      )
        late.set(frame, placeOf(frame, index));
      if (
        frame.type !== "derived" ||
        frame.rule.type !== "held" ||
        kept.has(frame)
      )
        continue;
      const stated: number = seconds[frame.moment] ?? Infinity;
      const second: number | null = stated === Infinity ? null : stated;
      const placed = second === null
        ? null
        : placeOf(frame, index, motionFromStart(motion, second))(
            second,
            bodiesOfFrame(frame.of[0]!).some((body) => firstOf(body) >= second) ? "right" : "left",
          )[0]!;
      if (placed) {
        kept.set(frame, { frame, at: placed.at });
        continue;
      }
      const reason: string = second === null
        ? "A frame stays where it is at a moment that never comes."
        : `A frame stays where it is at ${second} s, and it has no place there.`;
      told.push(
        stagedFinding(producer, {
          kind: "reference",
          segments: [...paths[index]!],
          value: second,
          expected: "A moment at which the frame has a place",
          reason,
          fix: "Name a moment at which its bodies exist and the frame has one answer.",
        }),
      );
      lost.add(index);
    }
  }

  const placeable: readonly number[] = [...frames.keys()].filter(
    (index) => !lost.has(index),
  );
  const asked: readonly IAutoMovieResolvedFrame[] = placeable.map(
    (index) => frames[index]!,
  );
  const every: readonly IAutoMovieResolvedFrame[] = placeable.flatMap(
    (index) => parts[index]!,
  );
  const tracks: readonly ILooseTrack[] = trackLoose(playback, every);
  const weighs: boolean = every.some(
    (one) => one.type === "derived" && one.rule.type === "mass",
  );
  const bodies: readonly AutoMovieKinematicsFrameReading.IBody[] = holdLines(motion.bodies, every);
  const open = (second: number, side: AutoMovieCompilerSide) => {
    const played = playMoment(playback, second, side, true);
    const before = [...late].flatMap(
      ([frame, place]): readonly AutoMovieKinematicsFrameReading.IKept[] => {
        const then = delayedSecond(frame, played.second, played.side, motion.interval.start, firstOf);
        const there = place(then.second, then.side)[0]!;
        return there === null
          ? []
          : [{ frame, at: there.at, ...(then.stands ? {} : { velocity: there.velocity }) }];
      },
    );
    const scene: Omit<AutoMovieKinematicsFrameReading.IProps, "frames"> = {
      bodies,
      relations: weighs ? relationsAt(motion, played.second, played.side) : [],
      loose: placeTracks(tracks, played),
      links: motion.bodies.map(
        (_, number) => played.bodies.get(number)?.links ?? null,
      ),
      bases: null,
      kept: [...kept.values(), ...before],
      tolerance,
    };
    return (wanted: readonly IAutoMovieResolvedFrame[]) => AutoMovieKinematicsFrameReading.place(
      { ...scene, frames: wanted },
    );
  };

  // A frame that lacks a place at one moment has none in a reading. Whatever is wrong with it at every moment is told here.
  const first = open(motion.interval.start, "right");
  for (const index of placeable) {
    const faults = parts[index]!.flatMap((frame) => {
      const tried = first([frame]);
      return tried.success ? [] : tried.errors;
    });
    if (faults.some(({ kind }) => kind !== "missing"))
      told.push(...faults.map((error) => ({ ...error, segments: [...paths[index]!] })));
  }

  return (second, side) => {
    const place = open(second, side);
    const whole = place(asked);
    const answers: readonly (ReturnType<FramePlacer>[number])[] = whole.success
      ? whole.value.map(({ at, velocity }) => ({ at, velocity: velocity! }))
      : asked.map((frame) => {
          const alone = place([frame]);
          return alone.success
            ? { at: alone.value[0]!.at, velocity: alone.value[0]!.velocity! }
            : null;
        });
    const read: (ReturnType<FramePlacer>[number])[] = frames.map(() => null);
    for (const [order, index] of placeable.entries())
      read[index] =
      answers[order]!;
    return read;
  };
}
