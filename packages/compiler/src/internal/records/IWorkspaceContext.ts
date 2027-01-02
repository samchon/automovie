import type { IAutoMovieCompilerQueryContext } from "@automovie/interface";

import type { RESERVE_COPY } from "./RESERVE_COPY";
import type { WORKSPACE } from "./WORKSPACE";
import type { reserveCopy } from "./reserveCopy";

/** Charge a private workspace to its opaque record while its frame is current. */
export interface IWorkspaceContext extends IAutoMovieCompilerQueryContext {
  readonly [WORKSPACE]?: (answer: object, bytes: number) => void;
  readonly [RESERVE_COPY]?: (bytes: number, output?: boolean) => ReturnType<typeof reserveCopy>;
}
