import type { IAutoMovieCompilerSkinRequest } from "../../session";

export interface ISkinJob extends Pick<IAutoMovieCompilerSkinRequest, "storage" | "maximumBytes" | "replace"> {
  readonly identity: string;
  verifyInput(): boolean;
  verifyOutput(bytes: Uint8Array): boolean;
  run(signal: AbortSignal): ReturnType<IAutoMovieCompilerSkinRequest["run"]>;
}
