import type {
  IAutoMovieDialogueLipSync,
  IAutoMovieDialogueSpeakerBinding,
  IAutoMovieMixFilmSound,
} from "@automovie/interface";

import { LIP_SYNC_MINIMUM_CORRELATION } from "../lip-sync/LIP_SYNC_MINIMUM_CORRELATION";
import { LIP_SYNC_WINDOW_SECONDS } from "../lip-sync/LIP_SYNC_WINDOW_SECONDS";
import { lipSyncWindowFrames } from "../lip-sync/lipSyncWindowFrames";
import { measureLipSyncLag } from "../lip-sync/measureLipSyncLag";
import { dialogueFrameLevels } from "../sound-mixing/dialogueFrameLevels";
import { prepareSoundSampleClock } from "../sound-rendering/prepareSoundSampleClock";
import type { IMeasureDialogueLipSyncProps } from "./IMeasureDialogueLipSyncProps";

/**
 * Measure the lip-sync of every actor that speaks a dialogue line, each from its own body
 * as it was drawn.
 *
 * The loudness of the line is compared with how far the body stands in its open sound. A
 * frame without the body is not read, and the entry counts such frames. The span of the
 * speech is widened by the frames of `LIP_SYNC_WINDOW_SECONDS` on each side and clipped to
 * the film.
 *
 * @param props The adopted lines, bindings, film plan and what was drawn.
 * @returns One entry per line and actor, in list order; one without an actor for a line
 *   nobody is bound to.
 */
export function measureDialogueLipSync(
  { lines, speakers, plan, drawn }: IMeasureDialogueLipSyncProps,
): IAutoMovieDialogueLipSync[] {
  const reach: number = lipSyncWindowFrames(
    plan.fps,
    LIP_SYNC_WINDOW_SECONDS,
  );
  if (lines.length === 0) return [];
  const speakerIndex: Map<
    string | undefined,
    { readonly binding: IAutoMovieDialogueSpeakerBinding; readonly own: number }[]
  > = new Map();
  const firstOwn: Map<IAutoMovieDialogueSpeakerBinding, number> = new Map();
  for (let position: number = 0; position < speakers.length; ++position) {
    const binding: IAutoMovieDialogueSpeakerBinding = speakers[position]!;
    let own: number | undefined = firstOwn.get(binding);
    if (own === undefined) {
      own = position;
      firstOwn.set(binding, own);
    }
    const key: string | undefined = binding.speaker;
    let bucket:
      | { readonly binding: IAutoMovieDialogueSpeakerBinding; readonly own: number }[]
      | undefined = speakerIndex.get(key);
    if (bucket === undefined) {
      bucket = [];
      speakerIndex.set(key, bucket);
    }
    bucket.push({ binding, own });
  }
  let sampleClock: ReturnType<typeof prepareSoundSampleClock> | null = null;
  return lines.flatMap(
    (entry: IAutoMovieMixFilmSound.ILine): IAutoMovieDialogueLipSync[] => {
      const { line } = entry;
      const bound: readonly {
        readonly binding: IAutoMovieDialogueSpeakerBinding;
        readonly own: number;
        readonly startFrame: number;
        readonly endFrame: number;
      }[] = (speakerIndex.get(line.speaker) ?? [])
        .map(({ binding, own }) => ({
          binding,
          own,
          startFrame: Math.max(line.startFrame, binding.startFrame ?? 0),
          endFrame: Math.min(line.endFrame, binding.endFrame ?? line.endFrame),
        }))
        .filter(
          ({ startFrame, endFrame }): boolean => startFrame < endFrame,
        );
      if (bound.length === 0)
        return [{ line: line.id, actor: null, status: "unmeasured", reason: "speaker-not-bound" }];
      // Preserve sample-clock and frame-boundary validation for bound lines
      // without reading `entry.samples` until an actor is actually staged.
      sampleClock ??= prepareSoundSampleClock(plan);
      sampleClock.at(line.startFrame);
      if (line.endFrame > line.startFrame) sampleClock.at(line.endFrame);
      // Gather drawn channels and the minimal staged frame range before reading PCM
      // so short actor bindings only compute RMS levels for the frames they actually use.
      const collected: {
        readonly actor: string;
        readonly first: number;
        readonly last: number;
        readonly channel: (number | null)[];
        readonly staged: boolean;
      }[] = bound.map(({ binding, own, startFrame, endFrame }) => {
        const { actor } = binding;
        const channel: (number | null)[] = [];
        let staged: boolean = false;
        const first: number = Math.max(0, startFrame - reach);
        const last: number = Math.min(plan.totalFrames, endFrame + reach);
        for (let frame: number = first; frame < last; ++frame) {
          const open: number | null = drawn[frame]?.[own] ?? null;
          staged ||= open !== null && frame >= startFrame && frame < endFrame;
          channel.push(open);
        }
        return { actor, first, last, channel, staged };
      });
      let minUsed: number = line.endFrame;
      let maxUsed: number = line.startFrame;
      for (const item of collected) {
        if (!item.staged) continue;
        if (item.first < minUsed) minUsed = item.first;
        if (item.last > maxUsed) maxUsed = item.last;
      }
      const levels: Float64Array | null =
        maxUsed > minUsed
          ? dialogueFrameLevels(
              plan,
              line,
              entry.samples,
              Math.max(line.startFrame, minUsed),
              Math.min(line.endFrame, maxUsed),
            )
          : null;
      return collected.map(
        ({ actor, first, last, channel, staged }): IAutoMovieDialogueLipSync => {
          if (!staged || levels === null)
            return { line: line.id, actor, status: "unmeasured", reason: "voice-not-staged" };
          const level: number[] = new Array<number>(last - first);
          for (let frame: number = first; frame < last; ++frame)
            level[frame - first] = levels[frame - line.startFrame] ?? 0;
          return {
            line: line.id,
            actor,
            status: "measured",
            ...measureLipSyncLag({
              channel,
              level,
              fps: plan.fps,
              windowSeconds: LIP_SYNC_WINDOW_SECONDS,
              minimumCorrelation: LIP_SYNC_MINIMUM_CORRELATION,
            }),
          };
        },
      );
    },
  );
}
