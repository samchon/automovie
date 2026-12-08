import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanShapeBlend } from "../../../pose-shape-blend/prepareHumanShapeBlend";
import type { IStuntFallLiveBlend } from "./IStuntFallLiveBlend";
import { prepareStuntFallBlendAngle } from "./prepareStuntFallBlendAngle";
import { prepareStuntFallBlendRoot } from "./prepareStuntFallBlendRoot";
import { prepareStuntFallBlendYaw } from "./prepareStuntFallBlendYaw";

/**
 * Blend postures whose named placement fields vary as the action runs.
 */
export function prepareStuntFallLiveBlend<Input>(
  from: IAutoMovieMotionHumanPosture,
  to: IAutoMovieMotionHumanPosture,
  live: IStuntFallLiveBlend<Input>,
): (weight: number, input: Input) => IAutoMovieMotionHumanPosture {
  // An explicit rotation is the attitude the blended yaw, pitch and roll
  // carry, so it is left out rather than taken whole from either end.
  const {
    rotation: _rotation,
    digits: _digits,
    ...shape
  }: IAutoMovieMotionHumanPosture = to;
  const rootAt: (weight: number, input: Input) => IAutoMovieVector3 =
    prepareStuntFallBlendRoot(from.root, to.root, live);
  const yawAt: (weight: number, input: Input) => number = prepareStuntFallBlendYaw(
    from.yaw,
    to.yaw,
    live,
  );
  const pitchAt: (weight: number, input: Input) => number = prepareStuntFallBlendAngle(
    from.pitch,
    to.pitch,
    live.fromPitch,
    live.toPitch,
  );
  const rollAt: (weight: number, input: Input) => number = prepareStuntFallBlendAngle(
    from.roll,
    to.roll,
    undefined,
    live.toRoll,
  );
  const jointsAt: NonNullable<IStuntFallLiveBlend<Input>["jointsAt"]> =
    live.jointsAt ?? prepareHumanShapeBlend(from.joints, to.joints);
  return (
    weight: number,
    input: Input,
  ): IAutoMovieMotionHumanPosture => {
    const fingers: IAutoMovieMotionHumanPosture["digits"] =
      weight < 0.5 ? from.digits : to.digits;
    return {
      ...shape,
      ...(fingers === undefined ? {} : { digits: fingers }),
      root: rootAt(weight, input),
      yaw: yawAt(weight, input),
      pitch: pitchAt(weight, input),
      roll: rollAt(weight, input),
      joints: jointsAt(weight, input),
    };
  };
}
