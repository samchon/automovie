import type { IAutoMovieRigidTransform as Frame } from "@automovie/interface";

import type { IFrameKey } from "./IFrameKey";

/** A frame of a held prop whose turn on its contact the coupled grip solve still chooses. */
export interface ISpunFrameKey extends IFrameKey {
  readonly spin?: {
    readonly stage?: object;
    readonly from: number;
    readonly to: number;
    readonly bias: number;
    readonly poses: (angle: number) => readonly Frame[];
  };
  readonly opening?: {
    readonly stage?: object;
    readonly minDeg: number;
    readonly maxDeg: number;
    readonly posesAt: (inclinationDeg: number) => readonly Frame[];
  };
}
