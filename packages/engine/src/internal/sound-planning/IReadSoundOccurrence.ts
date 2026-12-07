import { IAutoMovieProductionSoundEvent } from "@automovie/interface";

import type { ISoundMass } from "./ISoundMass";

export interface IReadSoundOccurrence {
  /** Where the sound comes from and how much of it there is. */
  mass: ISoundMass;

  /** What struck what, derived from the same current samples as the mass. */
  contact?: () => IAutoMovieProductionSoundEvent.IContact;
}
