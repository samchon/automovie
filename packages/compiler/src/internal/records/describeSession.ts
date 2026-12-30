import type { IAutoMovieCompilerStorage } from "@automovie/interface";

/** The program and machine determine which query results can be exchanged. */
export function describeSession(identity: IAutoMovieCompilerStorage.IIdentity): string {
  return JSON.stringify([
    identity.compilerDigest,
    identity.runtime,
    identity.platform,
    identity.architecture,
  ]);
}
