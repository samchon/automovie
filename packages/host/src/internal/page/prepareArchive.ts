import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieModelArchives } from "@automovie/interface";
import { types } from "node:util";

/** Let the compiler write the archive of a resolved input, whose kind is the producer's name. */
export function prepareArchive(
  { producer, preparation }: {
    readonly producer: string;
    readonly preparation: unknown;
  },
  { openCompiler = openSession }: IArchiveHost = {},
): IAutoMovieModelArchives[keyof IAutoMovieModelArchives]["archive"] {
  const compiler: AutoMovieCompiler = openCompiler({ brands: types });
  try {
    // The request came as JSON. The compiler judges both its kind and its input.
    const result = compiler.model.archive(
      producer as keyof IAutoMovieModelArchives,
      preparation as IAutoMovieModelArchives[keyof IAutoMovieModelArchives]["preparation"],
    );
    if (!result.success)
      throw new Error(JSON.stringify(result.errors), { cause: result.errors });
    return result.value;
  } finally {
    compiler.close();
  }
}

interface IArchiveHost {
  readonly openCompiler?: (props: AutoMovieCompiler.IProps) => AutoMovieCompiler;
}

function openSession(props: AutoMovieCompiler.IProps): AutoMovieCompiler {
  return new AutoMovieCompiler(props);
}
