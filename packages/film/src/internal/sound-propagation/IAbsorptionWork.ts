import type { IAutoMovieWorkObserver } from "@automovie/interface";

/** The current event mix owns each cached spectrum and filter until its last event. */
export interface IAbsorptionWork {
  readonly observer: IAutoMovieWorkObserver;
  readonly releases: (() => void)[];
}
