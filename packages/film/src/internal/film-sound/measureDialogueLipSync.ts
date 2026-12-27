import type {
  IAutoMovieDialogueLipSync,
  IAutoMovieMixFilmSound,
} from "@automovie/interface";

import { AutoMovieFilmLipSync } from "../../sound/AutoMovieFilmLipSync";
import type { AutoMovieFilmSound } from "../../sound/AutoMovieFilmSound";
import { lipSyncWindowFrames } from "../lip-sync/lipSyncWindowFrames";
import { measureLipSyncLag } from "../lip-sync/measureLipSyncLag";
import { dialogueFrameLevels } from "../sound-mixing/dialogueFrameLevels";
import type { IBoundSpeaker } from "./IBoundSpeaker";
import { bindDialogueSpeakers } from "./bindDialogueSpeakers";

/**
 * Measure the lip-sync of every actor that speaks a dialogue line, each from its own body
 * as it was drawn.
 *
 * The loudness of the line is compared with how far the body stands in its open sound. A
 * frame without the body is not read, and the entry counts such frames. The span of the
 * speech is widened by the frames `AutoMovieFilmLipSync` searches on each side and clipped
 * to the film.
 *
 * @param props The adopted lines, bindings, film plan and what was drawn.
 * @returns One entry per line and actor, in list order; one without an actor for a line
 *   nobody is bound to.
 */
export function measureDialogueLipSync(
  { lines, speakers, plan, drawn }: AutoMovieFilmSound.IMeasureDialogueLipSyncProps,
): IAutoMovieDialogueLipSync[] {
  const reach: number = lipSyncWindowFrames(
    plan.fps,
    AutoMovieFilmLipSync.windowSeconds,
  );
  return lines.flatMap(
    (
      { line, samples }: IAutoMovieMixFilmSound.ILine,
    ): IAutoMovieDialogueLipSync[] => {
      const bound: readonly IBoundSpeaker[] = bindDialogueSpeakers(line, speakers);
      if (bound.length === 0)
        return [{ line: line.id, actor: null, status: "unmeasured", reason: "speaker-not-bound" }];
      const levels: Float64Array = dialogueFrameLevels(plan, line, samples);
      return bound.map((
        { binding, startFrame, endFrame },
      ): IAutoMovieDialogueLipSync => {
        const { actor } = binding;
        const own: number = speakers.indexOf(binding);
        const channel: (number | null)[] = [];
        const level: number[] = [];
        let staged: boolean = false;
        const last: number = Math.min(plan.totalFrames, endFrame + reach);
        for (
          let frame: number = Math.max(0, startFrame - reach);
          frame < last;
          ++frame
        ) {
          const open: number | null = drawn[frame]?.[own] ?? null;
          staged ||= open !== null && frame >= startFrame && frame < endFrame;
          channel.push(open);
          level.push(levels[frame - line.startFrame] ?? 0);
        }
        return staged
          ? {
              line: line.id,
              actor,
              status: "measured",
              ...measureLipSyncLag({
                channel,
                level,
                fps: plan.fps,
                windowSeconds: AutoMovieFilmLipSync.windowSeconds,
                minimumCorrelation: AutoMovieFilmLipSync.minimumCorrelation,
              }),
            }
          : { line: line.id, actor, status: "unmeasured", reason: "voice-not-staged" };
      });
    },
  );
}
