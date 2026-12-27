import type {
  IAutoMovieCompilerRecords,
  IAutoMovieCompilerRegistry,
} from "@automovie/interface";

import { createRecording } from "../internal/records/createRecording";

/** Give the parts of the engine a place for what they compute. */
export namespace AutoMovieCompilerRecording {
  /** What is asked. */
  export interface IProps {
    /** The registry of the session. */
    readonly registry: IAutoMovieCompilerRegistry;
  }

  /**
   * Make the records of a session on its registry.
   *
   * Each definition becomes one computation of the session under its own name. An
   * equal input that reads equal things is answered without computing it again,
   * and an answer that stays equal after an edit leaves its readers alone. A name
   * that is used twice is refused with an exception when it is registered,
   * because it is a fault of the program and of no declaration.
   *
   * `identity` and `equals` are promises about cost. They change how
   * often something is computed and never what is answered.
   */
  export function create(props: IProps): IAutoMovieCompilerRecords {
    return createRecording(props.registry);
  }
}
