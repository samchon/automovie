import type {
  IAutoMoviePhysicalJointMotorCommand,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface IPhysicalJointMotorTerms {
  commanded: IAutoMoviePhysicalJointMotorCommand.IOutput;
  posture: IAutoMovieVector3 | undefined;
}
