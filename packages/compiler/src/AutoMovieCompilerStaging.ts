import type { IAutoMovieCompilerStaging } from "@automovie/interface";

import type { AutoMovieCompiler } from "./AutoMovieCompiler";
import { AutoMovieCompilerModule } from "./internal/session";

/** Compile stagings in a standalone session or the supplied compiler's entry. */
export class AutoMovieCompilerStaging
  extends AutoMovieCompilerModule
  implements IAutoMovieCompilerStaging
{
  public constructor(props: AutoMovieCompiler.IProps | AutoMovieCompiler = {}) {
    super(props);
  }

  public get compile(): IAutoMovieCompilerStaging["compile"] {
    return this.services.staging.compile;
  }

  public get keep(): IAutoMovieCompilerStaging["keep"] {
    return this.services.staging.keep;
  }
}
