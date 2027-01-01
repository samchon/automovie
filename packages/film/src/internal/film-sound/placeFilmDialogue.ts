import type {
  IAutoMovieDialogueSpeakerBinding,
  IAutoMovieFilmSound,
  IAutoMovieMixFilmSound,
  IAutoMovieResult,
  IAutoMovieVideoEncodingError,
} from "@automovie/interface";

import type { ISoundFrameClock } from "../sound-mixing/ISoundFrameClock";
import { speechEndFrame } from "../sound-mixing/speechEndFrame";
import { prepareSoundSampleClock } from "../sound-rendering/prepareSoundSampleClock";
import type { IFilmRecordings } from "./IFilmRecordings";
import { bindDialogueSpeakers } from "./bindDialogueSpeakers";
import { filmSoundFinding } from "./filmSoundFinding";
import { spokenLineSpan } from "./spokenLineSpan";

/**
 * Place the recording of each dialogue line on the film clock.
 *
 * A line that repeats an id, or whose recording is missing or holds no sample, is left
 * out, and speech past the final frame is cut there. Each is an error beside the lines
 * that sound, after what the reader found of the same line. Warn of each line that names
 * a speaker no actor is bound to while it sounds. A line of an off-screen voice names
 * none.
 */
export function placeFilmDialogue(
  { sound, totalFrames }: Pick<IAutoMovieMixFilmSound.IProps, "sound" | "totalFrames">,
  clock: ISoundFrameClock,
  recordings: IFilmRecordings["lines"],
): IAutoMovieResult<IAutoMovieMixFilmSound.ILine[], IAutoMovieVideoEncodingError> {
  const lines: IAutoMovieMixFilmSound.ILine[] = [];
  const errors: IAutoMovieVideoEncodingError[] = [];
  const warnings: IAutoMovieVideoEncodingError[] = [];
  const known: Set<string> = new Set();
  let sampleClock: ReturnType<typeof prepareSoundSampleClock> | undefined;
  let groups: Map<string, IAutoMovieDialogueSpeakerBinding[]> | undefined;
  function speakersFor(name: string): readonly IAutoMovieDialogueSpeakerBinding[] {
    if (!groups) {
      groups = new Map();
      for (const binding of sound.speakers) {
        const { speaker } = binding;
        const group = groups.get(speaker);
        if (group) group.push(binding);
        else groups.set(speaker, [binding]);
      }
    }
    return groups.get(name) ?? [];
  }
  for (const [index, line] of sound.lines.entries()) {
    const path: string = `$input.sound.lines[${index}]`;
    if (known.has(line.id)) {
      errors.push(
        filmSoundFinding(
          `${path}.id`,
          line.id,
          "A unique film dialogue line ID.",
          `Film sound declares line id "${line.id}" more than once.`,
          "Assign a distinct line ID before rendering.",
        ),
      );
      continue;
    }
    known.add(line.id);
    place(line, path);
  }
  return {
    ...(errors.length === 0 ? { success: true } : { success: false, errors }),
    value: lines,
    ...(warnings.length === 0 ? {} : { warnings }),
  };

  function place(line: IAutoMovieFilmSound.ILine, path: string): void {
    const second: number = line.startFrame / clock.fps;
    const read: ReturnType<typeof recordings.get> = recordings.get(line.id);
    warnings.push(...(read?.warnings ?? []));
    if (read !== undefined && !read.success) errors.push(...read.errors);
    if (
      read === undefined ||
      read.value === null ||
      read.value.samples.length === 0
    ) {
      // The findings of a failed reading tell already why the line is silent.
      if (read === undefined || read.success)
        errors.push(
          filmSoundFinding(
            path,
            line.id,
            "A recording with samples for each line that `listRecordings` names.",
            `Film sound line "${line.id}" has no recorded sample, so it is silent.`,
            "Read the recording of every listed line and give it by the id of the line.",
            second,
          ),
        );
      return;
    }
    let { samples }: IFilmRecordings.ILine = read.value;
    let endFrame: number = speechEndFrame(
      clock,
      line.startFrame,
      samples.length,
      sampleClock ??= prepareSoundSampleClock(clock),
    );
    if (endFrame > totalFrames) {
      errors.push(
        filmSoundFinding(
          `${path}.startFrame`,
          { startFrame: line.startFrame, endFrame, totalFrames },
          "The adopted speech span fits on the film clock.",
          `Film sound line "${line.id}" speaks until frame ${endFrame}, past the film's last frame ${totalFrames}.`,
          "Start the dialogue earlier or use a recording that fits the film.",
          second,
        ),
      );
      if (line.startFrame >= totalFrames) return;
      samples = samples.subarray(
        0,
        sampleClock.at(totalFrames) - sampleClock.at(line.startFrame),
      );
      endFrame = totalFrames;
    }
    const spoken: IAutoMovieMixFilmSound.ILine["line"] = spokenLineSpan(
      line,
      endFrame,
    );
    if (
      spoken.speaker !== undefined &&
      bindDialogueSpeakers(spoken, speakersFor(spoken.speaker)).length === 0
    )
      warnings.push({
        ...filmSoundFinding(
          `${path}.speaker`,
          spoken.speaker,
          "An actor bound to the line's speaker while the line sounds.",
          `Film sound line "${line.id}" is spoken by "${spoken.speaker}", whom no actor is bound to, so its lip-sync is not measured.`,
          "Bind the speaker to its actors in sound.speakers, or omit the speaker of an off-screen voice.",
          second,
        ),
        severity: "warning",
      });
    lines.push({ line: spoken, receipt: read.value.receipt, samples });
  }
}
