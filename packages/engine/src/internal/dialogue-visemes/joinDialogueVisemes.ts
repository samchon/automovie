import type {
  IAutoMovieDialogueMouthRange,
  IAutoMovieDialogueSpeakerBinding,
  IAutoMovieDialogueVisemeCompilation,
  IAutoMovieJoinDialogueVisemes,
} from "@automovie/interface";

export function joinDialogueVisemes(
  props: IAutoMovieJoinDialogueVisemes.IProps,
): IAutoMovieDialogueVisemeCompilation {
  if (props.line.speaker === undefined)
    return {
      join: { success: false, reason: "speaker-not-declared" },
      timeline: null,
    };
  const bindings: IAutoMovieDialogueSpeakerBinding[] = props.bindings.filter(
    (binding: IAutoMovieDialogueSpeakerBinding): boolean =>
      binding.speaker === props.line.speaker,
  );
  if (bindings.length === 0)
    return {
      join: { success: false, reason: "speaker-actor-not-found" },
      timeline: null,
    };
  if (bindings.length > 1)
    return {
      join: { success: false, reason: "speaker-actor-ambiguous" },
      timeline: null,
    };
  const binding: IAutoMovieDialogueSpeakerBinding = bindings[0]!;
  if (props.visemes.length === 0)
    throw new Error(`dialogue line "${props.line.id}" has no viseme timing`);
  if (
    props.line.startFrame < 0 ||
    props.line.endFrame <= props.line.startFrame ||
    props.sourceSampleRate <= 0 ||
    props.fps <= 0
  )
    throw new Error(
      `dialogue line "${props.line.id}" has an invalid range or rate`,
    );

  function frame(sample: number): number {
    return (
      props.line.startFrame + (sample * props.fps) / props.sourceSampleRate
    );
  }
  const ranges: IAutoMovieDialogueMouthRange[] = [];
  let cursor: number = props.visemes[0]!.startSample;
  for (const [index, viseme] of props.visemes.entries()) {
    if (
      viseme.startSample < cursor ||
      viseme.startSample < 0 ||
      viseme.endSample <= viseme.startSample ||
      frame(viseme.endSample) > props.line.endFrame
    )
      throw new Error(
        `dialogue line "${props.line.id}" viseme[${index}] is outside or overlaps its emission range`,
      );
    if (viseme.startSample > cursor)
      ranges.push({
        startFrame: frame(cursor),
        endFrame: frame(viseme.startSample),
        viseme: "sil",
      });
    ranges.push({
      startFrame: frame(viseme.startSample),
      endFrame: frame(viseme.endSample),
      viseme: viseme.viseme,
    });
    cursor = viseme.endSample;
  }
  return {
    join: {
      success: true,
      actor: binding.actor,
      timing: "emission",
      composition: "mouth-layer-over-authored-expression",
    },
    timeline: { line: props.line.id, actor: binding.actor, ranges },
  };
}
