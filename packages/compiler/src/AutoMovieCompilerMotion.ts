import type { IAutoMovieCompilerMotion } from "@automovie/interface";

import type { AutoMovieCompiler } from "./AutoMovieCompiler";
import { AutoMovieCompilerModule } from "./internal/session";

/** Compile motion in a standalone session or the supplied compiler's entry. */
export class AutoMovieCompilerMotion
  extends AutoMovieCompilerModule
  implements IAutoMovieCompilerMotion
{
  public constructor(props: AutoMovieCompiler.IProps | AutoMovieCompiler = {}) {
    super(props);
  }

  public get author(): IAutoMovieCompilerMotion["author"] {
    return this.services.motion.author;
  }

  public get query(): IAutoMovieCompilerMotion["query"] {
    return this.services.motion.query;
  }

  public get audit(): IAutoMovieCompilerMotion["audit"] {
    return this.services.motion.audit;
  }

  public get physics(): IAutoMovieCompilerMotion["physics"] {
    return this.services.motion.physics;
  }
}
