import type { IAutoMovieRigPose } from "../../rig/IAutoMovieRigPose";

/** Partial mutable update applied atomically to one realistic Human instance. */
export interface IAutoMovieHumanSkinInstancePatch {
  /** A new place of the root link. `null` puts it back to rest. Absent, it stays. */
  root?: IAutoMovieRigPose["root"];

  /**
   * Values of single coordinates, each in place of the one that the pose holds. The others stay. A
   * channel of the face can move joints and shapes at once.
   */
  values?: readonly IAutoMovieRigPose.IValue[];
}
