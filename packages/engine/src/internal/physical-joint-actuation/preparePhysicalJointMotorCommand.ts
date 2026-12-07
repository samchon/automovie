import type { IAutoMoviePhysicalJointMotorCommand } from "@automovie/interface";

import {
  preparePhysicalJointMotorTerms,
} from "./preparePhysicalJointMotorTerms";

export function preparePhysicalJointMotorCommand(
  prepared: Pick<
    IAutoMoviePhysicalJointMotorCommand.IInput,
    "joint" | "timestep"
  >,
): (
  input: Omit<
    IAutoMoviePhysicalJointMotorCommand.IInput,
    "joint" | "timestep"
  >,
) => IAutoMoviePhysicalJointMotorCommand.IOutput {
  const read = preparePhysicalJointMotorTerms(prepared, false);
  return (input) => read(input).commanded;
}
