import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameDerived,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { delayClock } from "../frame-reading/delayClock";
import { delayedSecond } from "../frame-reading/delayedSecond";
import { firstExistence } from "../frame-reading/firstExistence";
import { holdLines } from "../frame-reading/holdLines";
import { relationsAt } from "../motion-measuring/relationsAt";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { prepareWeights } from "../tree-sweep/prepareWeights";
import type { FramePlacer } from "./FramePlacer";
import type { ILooseTrack } from "./ILooseTrack";
import type { IPlayback } from "./IPlayback";
import { liveParts } from "./liveParts";
import { markChains } from "./markChains";
import { momentWithin } from "./momentWithin";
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
  shared?: IPlayback,
): FramePlacer {
  const firstOf = firstExistence(motion);
  let clock: ReturnType<typeof delayClock> | null = null;
  const plans = new Map<string, IPlayback>();
  const weigh: ReturnType<typeof prepareWeights> = prepareWeights();
  return follow(frames, paths, false);

  function follow(
    frames: readonly (IAutoMovieResolvedFrame | null)[],
    paths: readonly (readonly (string | number)[])[],
    stated: boolean,
  ): FramePlacer {
    if (frames.every((frame) => frame === null))
      return () => frames.map(() => null);
    const wants = markChains(
      motion,
      frames.filter((frame) => frame !== null),
    );
    let playback: IPlayback | undefined;
    // A handover reader already has all links of each asked body. Mass
    // frames still need their own weights and their ordered findings.
    if (wants.size && shared && [...wants].every(([body, want]) => shared.asked[body] && !want.mass)) {
      playback = shared;
    } else if (wants.size) {
      // Frames at different moments can read exactly the same links. Numbered
      // dependencies here are local to this one motion, including all holders.
      const key = JSON.stringify(
        [...wants].map(([body, want]) => [body, want.mass, want.links]),
      );
      // A live plan already has every piece. Otherwise a held frame reads
      // the startup pose and the held instant, with both sides at entry.
      const own = stated ? "held " + key : key;
      playback = plans.get(key) ?? (stated ? plans.get(own) : undefined);
      if (!playback) {
        playback = prepareStagedMotion(
          motion,
          motion.bodies.map((_, number) => wants.has(number)),
          wants,
          stated ? "held" : null,
          weigh,
        );
        plans.set(own, playback);
      }
      told.push(...playback.findings);
    }

    const kept: Map<IAutoMovieResolvedFrame, AutoMovieKinematicsFrameReading.IKept> = new Map();
    const late: Map<IAutoMovieResolvedFrameDerived, FramePlacer> = new Map();
    const lost: Set<number> = new Set();
    const parts: readonly (readonly IAutoMovieResolvedFrame[])[] = frames.map(
      (frame) => (frame ? liveParts(frame) : []),
    );
    type Held = { frame: IAutoMovieResolvedFrameDerived; index: number };
    const held = new Map<IAutoMovieResolvedFrameDerived, Held>();
    const groups = new Map<number, Held[]>();
    for (const [index, own] of parts.entries()) {
      if (own.length === 0) lost.add(index);
      for (const frame of own) {
        if (frame.type !== "derived") continue;
        if (frame.rule.type === "delayed" && !late.has(frame)) {
          clock ??= delayClock(motion);
          late.set(frame, follow(frame.of, [paths[index]!], false));
        }
        if (frame.rule.type !== "held" || held.has(frame)) continue;
        const entry = { frame, index };
        held.set(frame, entry);
        const second = seconds[frame.moment] ?? Infinity;
        if (second === Infinity) continue;
        const group = groups.get(second) ?? [];
        group.push(entry);
        groups.set(second, group);
      }
    }
    const places = new Map<IAutoMovieResolvedFrameDerived, ReturnType<FramePlacer>[number]>();
    for (const [second, group] of groups) {
      const place = follow(
        group.map(({ frame }) => frame.of[0]!),
        group.map(({ index }) => paths[index]!),
        true,
      );
      const answers = place(second, "left");
      for (const [i, { frame }] of group.entries())
        places.set(frame, answers[i]!);
    }
    for (const { frame, index } of held.values()) {
      const statedTime = seconds[frame.moment] ?? Infinity;
      const second = statedTime === Infinity ? null : statedTime;
      const placed = places.get(frame);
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
    if (held.size !== kept.size)
      for (const [index, own] of parts.entries())
        if (
          own.some((part) => part.type === "derived" && held.has(part) && !kept.has(part))
        )
          lost.add(index);

    const placeable: readonly number[] = [...frames.keys()].filter(
      (index) => !lost.has(index),
    );
    const asked: readonly IAutoMovieResolvedFrame[] = placeable.map(
      (index) => frames[index]!,
    );
    const every: readonly IAutoMovieResolvedFrame[] = placeable.flatMap(
      (index) => parts[index]!,
    );
    const tracks: readonly ILooseTrack[] = playback
      ? trackLoose(playback, every)
      : [];
    const weighs: boolean = every.some(
      (one) => one.type === "derived" && one.rule.type === "mass",
    );
    const bodies: readonly AutoMovieKinematicsFrameReading.IBody[] = holdLines(
      motion.bodies,
      every,
    );
    const baseKept: readonly AutoMovieKinematicsFrameReading.IKept[] = [...kept.values()];
    const lateEntries: readonly (readonly [IAutoMovieResolvedFrameDerived, FramePlacer])[] =
      late.size === 0 ? [] : [...late];
    const bodyCount: number = motion.bodies.length;
    const openScene = (
      second: number,
      side: AutoMovieCompilerSide,
    ): Omit<AutoMovieKinematicsFrameReading.IProps, "frames"> => {
      const played = playback
        ? playMoment(
            playback,
            second,
            side,
            true,
            undefined,
            stated ? firstOf : undefined,
          )
        : null;
      const at = played ?? momentWithin(motion.interval, second, side);
      let activeKept: readonly AutoMovieKinematicsFrameReading.IKept[] = baseKept;
      if (lateEntries.length > 0) {
        const activeClock = clock ?? undefined;
        const combined: AutoMovieKinematicsFrameReading.IKept[] = [...baseKept];
        for (let i: number = 0; i < lateEntries.length; ++i) {
          const [frame, place] = lateEntries[i]!;
          const then = delayedSecond(
            frame,
            at.second,
            at.side,
            motion.interval.start,
            firstOf,
            activeClock,
          );
          const there = place(then.second, then.side)[0]!;
          if (there !== null)
            combined.push({
              frame,
              at: there.at,
              ...(then.stands ? {} : { velocity: there.velocity }),
            });
        }
        activeKept = combined;
      }
      let links: AutoMovieKinematicsFrameReading.IProps["links"];
      if (played) {
        const list = new Array<AutoMovieKinematicsFrameReading.IProps["links"][number]>(bodyCount);
        for (let number: number = 0; number < bodyCount; ++number)
          list[number] = played.bodies.get(number)?.links ?? null;
        links = list;
      } else {
        links = [];
      }
      return {
        bodies,
        relations: weighs ? relationsAt(motion, at.second, at.side) : [],
        loose: played ? placeTracks(tracks, played) : [],
        links,
        bases: null,
        kept: activeKept,
        tolerance,
      };
    };

    // A frame that lacks a place at one moment has none in a reading. Whatever is wrong with it at every moment is told here.
    if (placeable.length === 0) return () => frames.map(() => null);
    const firstScene = openScene(motion.interval.start, "right");
    if (!AutoMovieKinematicsFrameReading.place({ ...firstScene, frames: every }).success)
      for (const index of placeable) {
        const faults = parts[index]!.flatMap((frame) => {
          const tried = AutoMovieKinematicsFrameReading.place({ ...firstScene, frames: [frame] });
          return tried.success ? [] : tried.errors;
        });
        if (faults.some(({ kind }) => kind !== "missing"))
          told.push(...faults.map((error) => ({ ...error, segments: [...paths[index]!] })));
      }

    return (second, side) => {
      const scene = openScene(second, side);
      const read: (ReturnType<FramePlacer>[number])[] = new Array(frames.length).fill(null);
      // Split only a failing range. A missing body need not make every other
      // frame in the scene pay for a separate placing.
      const put = (from: number, end: number): void => {
        const whole = AutoMovieKinematicsFrameReading.place({
          ...scene,
          frames: from === 0 && end === asked.length ? asked : asked.slice(from, end),
        });
        if (whole.success) {
          for (const [i, { at, velocity }] of whole.value.entries())
            read[placeable[from + i]!] = { at, velocity: velocity! };
        } else if (end - from > 1) {
          const mid = (from + end) >>> 1;
          put(from, mid);
          put(mid, end);
        }
      };
      put(0, asked.length);
      return read;
    };
  }
}
