import { AutoMovieEngineMath, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanPosture, IAutoMovieVector3 } from "@automovie/interface";
import { prepareHumanShapeBlend } from "../../../../posture/internal/prepareHumanShapeBlend";
import type { IStuntFallLiveBlend } from "./IStuntFallLiveBlend";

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
    prepareBlendRoot(from.root, to.root, live);
  const yawAt: (weight: number, input: Input) => number = prepareBlendYaw(
    from.yaw,
    to.yaw,
    live,
  );
  const pitchAt: (weight: number, input: Input) => number = prepareBlendAngle(
    from.pitch,
    to.pitch,
    live.fromPitch,
    live.toPitch,
  );
  const rollAt: (weight: number, input: Input) => number = prepareBlendAngle(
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

function prepareBlendRoot<Input>(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  { fromRoot, toRoot }: IStuntFallLiveBlend<Input>,
): (weight: number, input: Input) => IAutoMovieVector3 {
  if (fromRoot === undefined && toRoot === undefined)
    return AutoMovieEngineVector3.prepareLerp(from, to);
  const startAt: (input: Input) => IAutoMovieVector3 = fromRoot ?? (() => from);
  const endAt: (input: Input) => IAutoMovieVector3 = toRoot ?? (() => to);
  return (weight, input): IAutoMovieVector3 => {
    const start: IAutoMovieVector3 = startAt(input);
    const end: IAutoMovieVector3 = endAt(input);
    return AutoMovieEngineVector3.addScaled(
      start,
      AutoMovieEngineVector3.subtract(end, start),
      weight,
    );
  };
}

function prepareBlendYaw<Input>(
  from: number,
  to: number,
  { heading, toYaw }: IStuntFallLiveBlend<Input>,
): (weight: number, input: Input) => number {
  if (toYaw !== undefined)
    return (weight, input): number =>
      from + AutoMovieEngineMath.wrapDegrees(toYaw(input) - from) * weight;
  if (heading === undefined) {
    const turn: number = AutoMovieEngineMath.wrapDegrees(to - from);
    return (weight): number => from + turn * weight;
  }
  return (weight, input): number => {
    const yaw: number = heading(input);
    // Coincident headings reduce the wrapped delta to zero or NaN.
    return yaw + (yaw - yaw) * weight;
  };
}

function prepareBlendAngle<Input>(
  from: number,
  to: number,
  fromAngle: ((input: Input) => number) | undefined,
  toAngle: ((input: Input) => number) | undefined,
): (weight: number, input: Input) => number {
  if (fromAngle === undefined && toAngle === undefined) {
    const rise: number = to - from;
    return (weight): number => from + rise * weight;
  }
  const startAt: (input: Input) => number = fromAngle ?? (() => from);
  const endAt: (input: Input) => number = toAngle ?? (() => to);
  return (weight, input): number => {
    const start: number = startAt(input);
    return start + (endAt(input) - start) * weight;
  };
}
