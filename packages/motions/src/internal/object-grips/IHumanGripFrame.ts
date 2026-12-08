import type {
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** Canonical bone slot and its displayed grip-frame reader. */
export interface IHumanGripFrame {
  index: number;
  frame: (bones: IAutoMovieResolvedBones) => IAutoMovieRigidTransform;
}
