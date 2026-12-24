import type {
  IAutoMovieDialogueMouth,
  IAutoMovieDialogueMouthTrack,
  IAutoMovieSampleDialogueMouth,
} from "@automovie/interface";

import { DIALOGUE_JAW_OPENING_MM } from "../sound-mixing/DIALOGUE_JAW_OPENING_MM";
import { SOUND_FRAME_TOLERANCE } from "./SOUND_FRAME_TOLERANCE";
import { sampleDialogueChannels } from "./sampleDialogueChannels";
import { sampleDialogueVisemeWeights } from "./sampleDialogueVisemeWeights";

export function sampleDialogueMouth(
  props: IAutoMovieSampleDialogueMouth.IProps,
): IAutoMovieDialogueMouth {
  const { fps }: IAutoMovieDialogueMouthTrack = props.track;
  const frame: number = props.seconds * fps;

  // A frame within the tolerance of a boundary counts as that boundary, so
  // `f / fps × fps` that lands a hair below `f` still selects frame `f`.
  const whole: number = Math.floor(frame + SOUND_FRAME_TOLERANCE);
  let speaking: IAutoMovieDialogueMouthTrack.ILine | null = null;
  for (const line of props.track.lines)
    if (
      line.actor === props.actor &&
      whole >= line.startFrame &&
      whole < line.endFrame &&
      (speaking === null || line.startFrame >= speaking.startFrame)
    )
      speaking = line;
  if (speaking === null) return { jaw: 0, visemes: { sil: 1 }, voiceEffort: 1 };

  const jaw: number = speaking.jaw[whole - speaking.startFrame] ?? 0;
  const open: number = Math.min(1, Math.max(0, jaw / DIALOGUE_JAW_OPENING_MM));
  const channels: IAutoMovieDialogueMouthTrack.ILine["channels"] = speaking.channels;
  if (speaking.ranges !== null) {
    const voiceEffort: number = speaking.voiceEffort ?? 1;
    const visemes: IAutoMovieDialogueMouth["visemes"] = sampleDialogueVisemeWeights(
      {
        timeline: {
          line: speaking.line,
          actor: speaking.actor,
          ranges: speaking.ranges,
        },
        frame,
        fps,
      },
    );
    return {
      jaw,
      voiceEffort,
      visemes,
      ...(channels && { channels: sampleDialogueChannels(channels, open, visemes, voiceEffort) }),
    };
  }
  // The envelope already opens `aa` by the recorded level.
  return {
    jaw,
    voiceEffort: 1,
    visemes: open === 0 ? { sil: 1 } : { aa: open, sil: 1 - open },
    ...(channels && { channels: sampleDialogueChannels(channels, open, null, 1) }),
  };
}
