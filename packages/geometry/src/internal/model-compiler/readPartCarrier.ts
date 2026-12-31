import type { IAutoMovieCompilerModel, IAutoMovieCompilerModelProvider } from "@automovie/interface";

import { PART_CARRIER } from "./PART_CARRIER";

type Carry = NonNullable<IAutoMovieCompilerModelProvider.IView["carry"]>;

/** Ask an existing provider for the exact measurements of one mount, if it offers them. */
export function readPartCarrier(
  service: IAutoMovieCompilerModel & {
    readonly [PART_CARRIER]?: (target: Parameters<Carry>[0]["target"]) => Carry | undefined;
  },
  selection: Parameters<Carry>[0],
  request: IAutoMovieCompilerModelProvider.ICarrying,
): ReturnType<Carry> | undefined {
  return service[PART_CARRIER]?.(selection.target)?.(selection, request);
}
