import { AutoMovieCompiler, type IAutoMovieCompilerJobRequest } from "@automovie/compiler";
import type { IAutoMovieModelArchives } from "@automovie/interface";

import { withHostCompiler } from "../compiler/withHostCompiler";
import type { IStageKeeper } from "./IStageKeeper";

/** Let the compiler write the archive of a resolved input, whose kind is the producer's name. */
export function prepareArchive(
  { producer, preparation }: {
    readonly producer: string;
    readonly preparation: unknown;
  },
  host?: {
    readonly beginTrial?: (create: typeof AutoMovieCompiler.createJobTrial) => IAutoMovieCompilerJobRequest.ITrial;
    readonly keep?: IStageKeeper;
  },
): IAutoMovieModelArchives[keyof IAutoMovieModelArchives]["archive"] {
  const trial = host?.beginTrial?.(AutoMovieCompiler.createJobTrial);
  return withHostCompiler((compiler) => {
    // The request came as JSON. The compiler judges both its kind and its input.
    const result = compiler.model.archive(
      producer as keyof IAutoMovieModelArchives,
      preparation as IAutoMovieModelArchives[keyof IAutoMovieModelArchives]["preparation"],
    );
    for (const warning of result.warnings ?? [])
      process.stderr.write(JSON.stringify(warning) + "\n");
    if (!result.success)
      throw new Error(JSON.stringify(result.errors), { cause: result.errors });
    return result.value;
  }, trial, host?.keep);
}
