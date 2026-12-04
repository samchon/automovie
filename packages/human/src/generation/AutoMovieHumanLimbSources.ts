import type { IAutoMovieHumanLimbSources } from "@automovie/interface";

import * as implementation from "../internal/body-anatomy/humanLimbSources";

/** Invocation-owned independent limb factories, shared by selected originals and later tree assembly. */
export namespace AutoMovieHumanLimbSources {
  /** Enumerate authored source names without preparing a rest pose, curve, constraint or tree. */
  export function names(): string[] {
    return implementation.names();
  }

  /** Retain successful actual family owners in this invocation, with failures still visible. */
  export function create(
    input: IAutoMovieHumanLimbSources.IInput,
  ): IAutoMovieHumanLimbSources.IOutput {
    return implementation.create(input);
  }
}
