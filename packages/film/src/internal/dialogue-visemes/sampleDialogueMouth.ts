import type {
  IAutoMovieDialogueMouth,
  IAutoMovieDialogueMouthTrack,
  IAutoMovieSampleDialogueMouth,
} from "@automovie/interface";

import { DIALOGUE_ENVELOPE_JAW } from "../sound-mixing/DIALOGUE_ENVELOPE_JAW";
import { SOUND_FRAME_TOLERANCE } from "./SOUND_FRAME_TOLERANCE";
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
  if (speaking.ranges !== null)
    return {
      jaw,
      voiceEffort: speaking.voiceEffort ?? 1,
      visemes: sampleDialogueVisemeWeights({
        timeline: {
          line: speaking.line,
          actor: speaking.actor,
          ranges: speaking.ranges,
        },
        frame,
        fps,
      }),
    };
  const open: number = Math.min(
    1,
    Math.max(0, jaw / DIALOGUE_ENVELOPE_JAW.maximumOpeningMm),
  );
  // The envelope already opens `aa` by the recorded level.
  return {
    jaw,
    voiceEffort: 1,
    visemes: open === 0 ? { sil: 1 } : { aa: open, sil: 1 - open },
  };
}
