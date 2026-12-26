import type { IAutoMovieCompilerSharedStore } from "@automovie/interface";

import type { IAnswer } from "./IAnswer";
import type { SHARED_STORE } from "./SHARED_STORE";

/** Internal contract of a caller-owned bounded shared invariant store. */
export interface ISharedStore extends IAutoMovieCompilerSharedStore {
  readonly [SHARED_STORE]: {
    read(name: string, codeVersion: string, inputVersion: string): IAnswer | undefined;
    write(
      name: string,
      codeVersion: string,
      inputVersion: string,
      answer: IAnswer,
      bytes: number,
    ): void;
  };
}
