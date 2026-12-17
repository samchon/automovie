import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetString,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanHandVoiceString,
  IAutoMovieMotionHumanPartPressSites,
} from "@automovie/interface";

/**
 * Name the keys or strings of every note, on the notes' own seconds.
 *
 * A stopped note is one contact of the stopping hand, and one of the other hand
 * where the instrument is plucked. Both take the same string.
 */
export function declareHumanVoicedContacts({
  instrument,
  notes,
}: Pick<IAutoMovieMotionHumanHand.IMeasureVoice, "instrument" | "notes">):
  IAutoMovieMotionHumanPartPressSites.IContact<never>[] {
  return notes.flatMap((
    note: IAutoMovieMotionHumanHand.IVoiceNote,
    index: number,
  ): IAutoMovieMotionHumanPartPressSites.IContact<never>[] => {
    const hand: Pick<
      IAutoMovieMotionHumanPartPressSites.IContact<never>,
      "side" | "digit"
    > = {
      ...(note.side === undefined ? {} : { side: note.side }),
      ...(note.digit === undefined ? {} : { digit: note.digit }),
    };
    if (instrument.type === "keys")
      return [{
        ...hand,
        target: {
          type: "site",
          entity: instrument.prop,
          site: `key${note.pitch - (instrument.zero ?? 0)}`,
        },
        travel: instrument.travel,
        time: note.time,
        hold: note.duration,
        ...(note.keyTiming === undefined
          ? {}
          : { touch: note.keyTiming.attack, rest: note.keyTiming.released }),
      }];
    if (instrument.type === "strings")
      return [{
        ...hand,
        target: {
          type: "string",
          entity: instrument.prop,
          site: `string${note.pitch}`,
        },
        time: note.time,
        hold: note.duration,
      }];

    const choice: string = `note${index + 1}`;
    const stop: AutoMovieHumanSide = instrument.stop ?? "left";
    const strings: readonly IAutoMovieMotionHumanHandVoiceString[] =
      instrument.strings.filter((
        { site, pitch }: IAutoMovieMotionHumanHandVoiceString,
      ): boolean =>
        (note.fretTiming?.site ?? site) === site &&
        note.pitch >= pitch && note.pitch <= pitch + instrument.frets);
    const stopped: IAutoMovieMotionHumanPartPressSites.IContact<never> = {
      ...hand,
      side: stop,
      target: strings.map((
        { site, pitch }: IAutoMovieMotionHumanHandVoiceString,
      ): IAutoMovieMotionFrameTargetString => ({
        type: "string",
        entity: instrument.prop,
        site,
        fret: note.pitch - pitch,
      })),
      choice,
      time: note.fretTiming?.stop ?? note.time,
      rest: note.time + note.duration,
    };
    return instrument.sound !== "pluck"
      ? [stopped]
      : [stopped, {
          side: stop === "left" ? "right" : "left",
          target: strings.map((
            { site }: IAutoMovieMotionHumanHandVoiceString,
          ): IAutoMovieMotionFrameTargetString => ({
            type: "string",
            entity: instrument.prop,
            site,
          })),
          choice,
          time: note.fretTiming?.sound ?? note.time,
        }];
  });
}
