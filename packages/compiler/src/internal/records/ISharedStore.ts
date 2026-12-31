import type { IAutoMovieCompilerSharedStore } from "@automovie/interface";

import type { IAutoMovieCompilerJobRequest } from "../../session";
import type { IAnswer } from "./IAnswer";
import type { ICharge } from "./ICharge";
import type { SHARED_STORE } from "./SHARED_STORE";

/** Internal contract of a caller-owned bounded shared invariant store. */
export interface ISharedStore extends IAutoMovieCompilerSharedStore {
  readonly [SHARED_STORE]: {
    /** Opaque sampling identity, independent of every participating session. */
    readonly owner: object;
    /** Bytes already accounted for by the caller-owned store. */
    readonly sizeOf: (owner: object) => number;
    /** Return a deterministic partition token for a session's installed generators, model factories and environment kinds. */
    identify(
      generators?: readonly unknown[],
      modelFactories?: object,
      environmentKinds?: ReadonlyMap<string, unknown>,
    ): string;

    read(
      name: string,
      codeVersion: string,
      inputVersion: string,
      installation?: string,
    ): { readonly answer: IAnswer; readonly loanTrace?: string | null } | undefined;

    /** `owners` are the objects that hold the bytes of the answer. One that several answers hold counts once. */
    write(
      name: string,
      codeVersion: string,
      inputVersion: string,
      answer: IAnswer,
      owners: ReadonlyMap<object, number>,
      installation?: string,
      loanTrace?: string | null,
      charges?: ReadonlyMap<object, ICharge>,
      trial?: IAutoMovieCompilerJobRequest.ITrial,
      onShare?: (owner: object, bytes: number) => void,
    ): void;
  };
}
