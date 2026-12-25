import type { IAutoMoviePreparationHost } from "@automovie/interface";

/** One preparation's timers and findings, released after reporting. */
export interface IPreparationReport {
  observe(event: IAutoMoviePreparationHost.IEvent): void;
  finish(): boolean;
}
