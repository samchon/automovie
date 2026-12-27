import type { IAutoMovieMixFilmSound } from "@automovie/interface";

/** The sound events of a film: those that were prepared, or else those given. */
export function readFilmSoundEvents(
  { events, eventPreparation }: Pick<IAutoMovieMixFilmSound.IProps, "events" | "eventPreparation">,
): IAutoMovieMixFilmSound.IEvents | undefined {
  return eventPreparation === undefined
    ? events
    : (eventPreparation.value ?? undefined);
}
