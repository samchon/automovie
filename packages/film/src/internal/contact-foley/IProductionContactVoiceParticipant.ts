import type { IAutoMovieProductionSoundEvent } from "@automovie/interface";

export type IProductionContactVoiceParticipant = Pick<
  IAutoMovieProductionSoundEvent.IContactParticipant,
  "material" | "sizeMeters"
>;
