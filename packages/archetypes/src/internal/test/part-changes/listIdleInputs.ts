import type { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePart } from "@automovie/interface";

import { comparePartProducts } from "./comparePartProducts";
import { listChangedProducts } from "./listChangedProducts";
import { raiseInputs } from "./raiseInputs";
import { readPartProducts } from "./readPartProducts";

/** The inputs whose change alone leaves every product as it was. */
export function listIdleInputs<Input extends object>(
  compiler: AutoMovieCompiler,
  make: (input: Input) => IAutoMoviePart,
  input: Input,
  raised: Partial<Input>,
): readonly string[] {
  const before = readPartProducts(compiler, make(input));
  return Object.entries(raiseInputs(input, raised)).flatMap(([name, changed]) => {
    const after = readPartProducts(compiler, make(changed));
    return listChangedProducts(comparePartProducts(before, after)).length ? [] : [name];
  });
}
