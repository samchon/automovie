import type { IAutoMovieDecodedScore } from "@automovie/interface";

import type { IAutoMovieScore } from "../../score/IAutoMovieScore";

/**
 * State a score in the older type, which holds only sounded MIDI keys, one
 * finger from 1 to 5 and ticks per quarter note. Whatever it cannot hold is
 * reported in `unsupported`.
 *
 * @todo Waits for `IAutoMovieDecodedScore` in the interface to hold the fields
 *   of `IAutoMovieScore`. Then `read` returns the score itself.
 * @throws {Error} When the ticks divide a second, or a note is outside the MIDI
 *   keys.
 */
export function restateScore(score: IAutoMovieScore): IAutoMovieDecodedScore {
  if (score.clock.type !== "quarter")
    throw new Error(
      "The ticks of this file divide a second by an SMPTE time code, not a quarter note; read it with decode.",
    );
  const unsupported: IAutoMovieDecodedScore.IUnsupported[] = [
    ...score.unsupported,
  ];
  for (const { tick, numerator, denominator, ambiguous } of score.meters)
    if (ambiguous)
      unsupported.push({
        kind: "meter",
        track: null,
        tick,
        reason: `${numerator}/${denominator} is read as ${numerator} simple beats; say with grouping whether three counts make one`,
      });
  score.played.forEach(({ bar }, index: number): void => {
    const next: number = score.played[index + 1]?.bar ?? score.bars.length;
    if (next === bar + 1) return;
    const { tick, length }: IAutoMovieScore.IBar = score.bars[bar]!;
    unsupported.push({
      kind: "repeat",
      track: 0,
      tick: tick + length,
      reason:
        next === score.bars.length
          ? "the piece ends here when it is played; the notes stand as written"
          : `bar ${next} follows here when it is played; the notes stand as written`,
    });
  });

  const notes: IAutoMovieDecodedScore.INote[] = [];
  for (const note of score.notes) {
    const { track, onset: tick, pitch }: IAutoMovieScore.INote = note;
    const report = (
      kind: IAutoMovieDecodedScore.IUnsupported["kind"],
      reason: string,
    ): void => {
      unsupported.push({ kind, track, tick, reason });
    };
    if (note.grace !== null) {
      report(
        "graceNote",
        "a grace note has no duration of its own and is left out",
      );
      continue;
    }
    if (note.cue) {
      report("cueNote", "a cue note is not sounded and is left out");
      continue;
    }
    if (pitch === null) {
      report("unpitchedNote", "an unpitched note has no key and is left out");
      continue;
    }
    if (!Number.isInteger(pitch)) {
      report(
        "microtone",
        `a height of ${pitch} semitones is not a key and is left out`,
      );
      continue;
    }
    if (pitch < 0 || pitch > 127)
      throw new Error(
        `Part ${track} has a note at tick ${tick} of key ${pitch}, outside the MIDI keys 0 to 127.`,
      );
    if (note.marks.some(({ type }): boolean => type === "ornaments"))
      report(
        "ornament",
        "an ornament is not played out; the written note is read",
      );
    if (note.marks.some(({ type }): boolean => type === "fermata"))
      report(
        "fermata",
        "a fermata adds no time; give its pause where the score is placed",
      );
    const fingers: IAutoMovieScore.IMark[] = note.marks
      .filter(({ type }): boolean => type === "technical")
      .flatMap(({ children }): readonly IAutoMovieScore.IMark[] => children)
      .filter(
        ({ type, attributes }): boolean =>
          type === "fingering" && attributes.alternate !== "yes",
      );
    const finger: number = Number(fingers[0]?.text);
    const held: boolean =
      fingers.length === 1 &&
      fingers[0]!.attributes.substitution !== "yes" &&
      Number.isInteger(finger) &&
      finger >= 1 &&
      finger <= 5;
    if (fingers.length !== 0 && !held)
      report(
        "fingering",
        `key ${pitch} is fingered "${fingers.map(({ text }): string => text).join(",")}", not one finger from 1 to 5`,
      );
    notes.push({
      track,
      channel: note.channel,
      pitch,
      velocity: note.velocity,
      onset: tick,
      duration: note.duration,
      voice: note.voice,
      staff: note.staff,
      fingering: held ? finger : null,
      seconds: note.seconds,
    });
  }
  return {
    format: score.format,
    division: score.clock.ticks,
    tempos: score.tempos,
    meters: score.meters.map(
      ({ tick, numerator, denominator }): IAutoMovieDecodedScore.IMeter => ({
        tick,
        numerator,
        denominator,
      }),
    ),
    beats: score.beats,
    notes,
    unsupported: unsupported.sort(
      (a, b): number =>
        Number(a.track === null) - Number(b.track === null) ||
        a.tick - b.tick,
    ),
  };
}
