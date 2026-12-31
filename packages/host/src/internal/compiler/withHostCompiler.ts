import { AutoMovieCompiler, type IAutoMovieCompilerJobRequest } from "@automovie/compiler";
import { types } from "node:util";

/** Run one synchronous compilation with the host's collection checks and release the session on return or failure. */
export function withHostCompiler<Value>(
  run: (compiler: AutoMovieCompiler) => Value,
  trial?: IAutoMovieCompilerJobRequest.ITrial,
  keep?: NonNullable<ConstructorParameters<typeof AutoMovieCompiler>[0]>["keep"],
): Value {
  using compiler = new AutoMovieCompiler({
    brands: types,
    ...(trial && { trial: () => trial }),
    ...(keep && { keep }),
  });
  return run(compiler);
}
