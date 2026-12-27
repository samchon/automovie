import type {
  IAutoMovieConstraintError,
  IAutoMovieDialogueMouthRange,
  IAutoMovieDialogueSpeakerBinding,
  IAutoMovieDialogueVisemeCompilation,
  IAutoMovieJoinDialogueVisemes,
  IAutoMovieProductionLipSyncJoin,
} from "@automovie/interface";

import { productionSoundFinding } from "../sound-rendering/productionSoundFinding";

/**
 * Bind timed visemes to the speaker of a line.
 *
 * A viseme that overlaps the one before it or leaves the line is cut to the free time, one
 * with none left is passed over, and a warning names each. A line without timing or span
 * leaves the mouth as it is.
 *
 * @throws When a rate is not positive.
 */
export function joinDialogueVisemes(
  props: IAutoMovieJoinDialogueVisemes.IProps,
): IAutoMovieDialogueVisemeCompilation {
  if (props.line.speaker === undefined)
    return notJoined("speaker-not-declared", "$input.line.speaker", undefined);
  const bindings: IAutoMovieDialogueSpeakerBinding[] = props.bindings.filter(
    (binding: IAutoMovieDialogueSpeakerBinding): boolean =>
      binding.speaker === props.line.speaker,
  );
  if (bindings.length === 0)
    return notJoined("speaker-actor-not-found", "$input.bindings", props.line.speaker);
  if (bindings.length > 1)
    return notJoined("speaker-actor-ambiguous", "$input.bindings", bindings);
  const binding: IAutoMovieDialogueSpeakerBinding = bindings[0]!;
  if (props.sourceSampleRate <= 0 || props.fps <= 0)
    throw new Error(`Dialogue line "${props.line.id}" needs positive rates.`);
  const warnings: IAutoMovieConstraintError[] = [];
  function warn(
    path: string,
    value: unknown,
    expected: string,
    reason: string,
    fix: string,
  ): void {
    warnings.push({
      ...productionSoundFinding("temporal", path, value, expected, `Dialogue line "${props.line.id}" ${reason}`, fix),
      severity: "warning",
    });
  }
  const spans: boolean = props.line.startFrame >= 0 &&
    props.line.endFrame > props.line.startFrame;
  if (!spans)
    warn("$input.line", [props.line.startFrame, props.line.endFrame], "A start at or after frame 0 and an end after it",
      "has no span, so its mouth does not move.", "Correct the frames of the line.");
  else if (props.visemes.length === 0)
    warn("$input.visemes", [], "The timed sounds of the line",
      "has no viseme timing, so its mouth does not move.", "Give the phonemes of the line with their samples.");
  const last: number = ((props.line.endFrame -
    props.line.startFrame) *
    props.sourceSampleRate) /
    props.fps;

  function frame(sample: number): number {
    return (
      props.line.startFrame + (sample * props.fps) / props.sourceSampleRate
    );
  }
  const ranges: IAutoMovieDialogueMouthRange[] = [];
  let cursor: number | null = null;
  for (const [index, viseme] of spans ? props.visemes.entries() : []) {
    const start: number = Math.max(viseme.startSample, cursor ?? 0);
    const end: number = Math.min(viseme.endSample, last);
    if (
      start !== viseme.startSample ||
      end !== viseme.endSample ||
      end <= start
    )
      warn(`$input.visemes[${index}]`, [viseme.startSample, viseme.endSample], `Samples from ${cursor ?? 0} to ${last}, the end after the start`,
        `viseme[${index}] is outside or overlaps its emission range, so ${end > start ? "only its free part is" : "it is not"} shown.`,
        "Correct the samples of the viseme or the span of the line.");
    if (end <= start) continue;
    if (cursor !== null && start > cursor)
      ranges.push({
        startFrame: frame(cursor),
        endFrame: frame(start),
        viseme: "sil",
      });
    ranges.push({
      startFrame: frame(start),
      endFrame: frame(end),
      viseme: viseme.viseme,
    });
    cursor = end;
  }
  return {
    join: {
      success: true,
      value: {
        type: "available",
        actor: binding.actor,
        timing: "emission",
      },
      ...(warnings.length ? { warnings } : {}),
    },
    timeline: { line: props.line.id, actor: binding.actor, ranges },
  };

  function notJoined(
    reason: IAutoMovieProductionLipSyncJoin.IUnavailable["reason"],
    path: string,
    value: unknown,
  ): IAutoMovieDialogueVisemeCompilation {
    return {
      join: {
        success: false,
        value: { type: "not-run", reason },
        errors: [{
          domain: "constraint",
          kind: "coverage",
          severity: "error",
          path,
          value,
          expected: "One declared actor binding for the line's speaker",
          reason: `Dialogue line "${props.line.id}" could not bind its lip-sync actor (${reason}).`,
          fix: "Declare the line's speaker and bind that speaker to exactly one actor.",
        }],
      },
      timeline: null,
    };
  }
}
