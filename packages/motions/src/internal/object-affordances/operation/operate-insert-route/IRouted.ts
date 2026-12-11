import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanOperate,
} from "@automovie/interface";
import type { operateLongInsert } from "../operateLongInsert";

/**
 * A routed operation.
 */
export interface IRouted {
  /**
   * The context, an insertion's depth resolved.
   */
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanOperate.IParams>;

  /**
   * The long insertion's plan, when it applies.
   */
  plan?: ReturnType<typeof operateLongInsert>;
}
