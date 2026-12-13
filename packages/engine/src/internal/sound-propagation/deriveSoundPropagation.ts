import {
  IAutoMovieProductionSoundEvent,
  type IAutoMovieDeriveSoundPropagation,
} from "@automovie/interface";

import { powBinary64 } from "../binary64/binary64Operations";
import { assertAtLeast } from "./assertAtLeast";
import { assertNonnegative } from "./assertNonnegative";
import { assertPositive } from "./assertPositive";

export function deriveSoundPropagation(
  props: IAutoMovieDeriveSoundPropagation.IProps,
): NonNullable<IAutoMovieProductionSoundEvent["propagation"]> {
  assertNonnegative(props.distanceMeters, "sound propagation distance");
  assertAtLeast(props.emissionFrame, "sound propagation emission frame", 0);
  assertAtLeast(
    props.segmentEndFrame,
    "sound propagation segment end frame",
    props.emissionFrame + 1,
  );
  assertPositive(props.fps, "sound propagation frame rate");
  assertAtLeast(props.totalFrames, "sound propagation total frames", 1);
  if (props.emissionFrame >= props.totalFrames)
    throw new Error("sound propagation emission frame lies outside the film");
  if (props.segmentEndFrame > props.totalFrames)
    throw new Error("sound propagation segment end lies outside the film");
  assertPositive(
    props.profile.speedOfSoundMetersPerSecond,
    "sound propagation speed",
  );
  assertNonnegative(
    props.profile.distanceGain.coefficient,
    "sound propagation distance coefficient",
  );
  if (
    props.profile.assumptions.length === 0 ||
    props.profile.assumptions.some(
      (assumption: string): boolean => assumption.trim().length === 0,
    )
  )
    throw new Error(
      "sound propagation profile must state non-blank physical assumptions",
    );

  const delaySeconds: number =
    props.distanceMeters / props.profile.speedOfSoundMetersPerSecond;
  const arrivalFrame: number =
    props.emissionFrame + Math.round(delaySeconds * props.fps);
  if (arrivalFrame >= props.totalFrames)
    throw new Error(
      `sound propagation arrival frame ${arrivalFrame} lies outside the ${props.totalFrames}-frame film`,
    );
  const crossed: boolean = arrivalFrame >= props.segmentEndFrame;
  const boundary: NonNullable<
    IAutoMovieProductionSoundEvent["propagation"]
  >["boundary"] = crossed
    ? props.profile.segmentBoundary === "carry-across-cut"
      ? "carried-across-cut"
      : "trimmed-at-segment"
    : "inside-segment";

  let highFrequencyGain: number | null;
  if (props.profile.spectral.kind === "none") highFrequencyGain = null;
  else {
    assertNonnegative(
      props.profile.spectral.absorptionDbPerMeter,
      "sound propagation high-frequency absorption",
    );
    highFrequencyGain = powBinary64(10, (-props.profile.spectral.absorptionDbPerMeter * props.distanceMeters) /
        20);
  }

  return {
    profile: props.profile.id,
    arrivalFrame,
    arrivalTimeSeconds: arrivalFrame / props.fps,
    distanceGain:
      1 /
      (1 +
        props.profile.distanceGain.coefficient *
          props.distanceMeters *
          props.distanceMeters),
    highFrequencyGain,
    boundary,
  };
}
