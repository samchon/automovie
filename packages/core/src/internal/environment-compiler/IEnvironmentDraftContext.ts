import type { IAutoMovieEnvironmentModelSource } from "@automovie/interface";

import type { IEnvironmentFinding } from "./IEnvironmentFinding";
import type { IEnvironmentModel } from "./IEnvironmentModel";

/** What a service works with while it drafts a content. */
export interface IEnvironmentDraftContext {
  /**
   * Compile or read a model.
   *
   * @param source Where the model comes from.
   * @param path Its place in the content, which its findings carry.
   * @returns The model, or `null` after its findings were reported.
   */
  readonly model: (
    source: IAutoMovieEnvironmentModelSource,
    path: string,
  ) => IEnvironmentModel | null;

  /** Report a finding. The draft goes on to collect independent ones. */
  readonly report: (finding: IEnvironmentFinding) => void;
}
