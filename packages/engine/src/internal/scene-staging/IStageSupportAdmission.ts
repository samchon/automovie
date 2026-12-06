import type { IAutoMovieStageSupportWindow } from "@automovie/interface";

/** One actor's admitted support windows. */
export interface IStageSupportAdmission {
  node: string;
  windows: readonly IAutoMovieStageSupportWindow[];
}
