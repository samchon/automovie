import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMovieEnginePhysicalStanceJointTarget } from "../../physics/AutoMovieEnginePhysicalStanceJointTarget";
import {
  inverse as inverseQuaternion,
  multiply,
  rotateVector,
} from "../rotation/quaternion";
import { add, dot, scale, subtract } from "../vectors/vector3";
import { swingPhysicalStanceJointTarget } from "./swingPhysicalStanceJointTarget";

export function preparePhysicalStanceJointTargetCompute(
  frames: AutoMovieEnginePhysicalStanceJointTarget.IFrames,
): (input: AutoMovieEnginePhysicalStanceJointTarget.IInput) => AutoMovieEnginePhysicalStanceJointTarget.IResult {
  const { parentFrame, childFrame }: AutoMovieEnginePhysicalStanceJointTarget.IFrames = frames;
  return (input: AutoMovieEnginePhysicalStanceJointTarget.IInput): AutoMovieEnginePhysicalStanceJointTarget.IResult => {
  // During the hip strategy the stance hips release the trunk along its axis:
  // the intended attitude keeps the actual one's turn
  // about that axis, its error's twist about it removed, and the intended
  // spin the actual one's along it.
    const intended:
    | AutoMovieEnginePhysicalStanceJointTarget.IHipIntended
    | undefined =
    input.role !== "hip"
      ? undefined
      : input.release === undefined
        ? input.intended
        : {
            rotation: multiply(
              swingPhysicalStanceJointTarget(
                multiply(
                  input.intended.rotation,
                  inverseQuaternion(input.actual.parent),
                ),
                input.release,
              ),
              input.actual.parent,
            ),
            spin: add(
              input.intended.spin,
              scale(
                input.release,
                dot(
                  input.actual.parentSpin,
                  input.release,
                ) -
                  dot(
                    input.intended.spin,
                    input.release,
                  ),
              ),
            ),
          };
    const parent: IAutoMovieQuaternion =
    input.role === "planted"
      ? input.actual.parent
      : input.role === "hip"
        ? intended!.rotation
        : input.goal.parent;
    const child: IAutoMovieQuaternion =
    input.role === "planted"
      ? input.latched
      : input.role === "hip"
        ? input.actual.child
        : input.goal.child;
    const frame: IAutoMovieQuaternion = multiply(
      parent,
      parentFrame,
    );
    const spin: IAutoMovieVector3 =
    input.role === "hip"
      ? subtract(
          input.actual.childSpin,
          intended!.spin,
        )
      : subtract(
          input.goal.childSpin,
          input.goal.parentSpin,
        );
    const inverse: IAutoMovieQuaternion =
    inverseQuaternion(frame);
    return {
      target: multiply(
        inverse,
        multiply(child, childFrame),
      ),
      velocity: rotateVector(inverse, spin),
    };
  };
}
