import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import type { IReader as IPrepareReadPropGripReader } from "./IReader";

/**
 * The action's prop readers and aim.
 */
export interface IContext {
  /*
   * A prop's reader, by subject id.
   */
  prop(subject: string): IPrepareReadPropGripReader;

  /*
   * A target's displayed point and normal at a film second.
   */
  prepareAim: IAutoMovieMotionHumanActionContext["prepareAim"];
}
