import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import type { IGoalTrack } from "../human-goals/IGoalTrack";

export interface IWearTransfer {
  readonly previous: Reader.ICustody;
  readonly pickup?: Reader.ICustody;
  readonly worn: Reader.ICustody;
  readonly grip?: Reader.IContact;
  readonly bearing: Reader.IContact;
  readonly arms: readonly IGoalTrack[];
}
