import type { IAutoMovieRigPose } from "@automovie/interface";

/** One named pose of joint angles. */
export interface IHumanCapturePoseEntry {
  /** Short pose identifier. */
  readonly name: string;

  /** Values of joints, clinical degrees for a turn. What they leave out rests or follows. */
  readonly values: readonly IAutoMovieRigPose.IValue[];
}
