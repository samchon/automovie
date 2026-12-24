import type { IAutoMoviePreparationHost } from "@automovie/interface";

/** Capture page services required to load a host-prepared skin archive. */
export interface IHumanCaptureSkinHost
  extends Pick<IAutoMoviePreparationHost, "__automovieMotionProgress"> {
  readonly location?: Pick<Location, "hostname">;
  fetch(input: string, init?: RequestInit): Promise<Response>;
}
