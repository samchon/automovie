import type { IAutoMovieMotionHumanDriveKey, IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

interface IBoundKey extends Omit<IAutoMovieMotionHumanDriveKey, "travel"> {
  readonly travel: IAutoMovieMotionHumanDriveKey["travel"] | "forwardStop";
}

export interface IDriveInput {
  readonly minimumJerk?: true;
  readonly row: Reader.IAction;
  readonly keys: readonly IBoundKey[];
  readonly path: readonly (string | number)[];
}
