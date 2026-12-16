import type { IAutoMovieMotionHumanActionContext } from "../human/action/IAutoMovieMotionHumanActionContext";
import type { IAutoMovieMotionHumanBinding } from "./IAutoMovieMotionHumanBinding";

/** Live action context and prepared handles for one human occurrence. */
export interface IAutoMovieMotionHumanInput {
  /** The input category. */
  readonly type: "human";

  /** Name in the binding environment. */
  readonly name: string;

  /** The original occurrence context. */
  readonly context: IAutoMovieMotionHumanActionContext;

  /** Optional prepared outcomes and length overrides. */
  readonly binding?: IAutoMovieMotionHumanBinding<string, string>;
}
