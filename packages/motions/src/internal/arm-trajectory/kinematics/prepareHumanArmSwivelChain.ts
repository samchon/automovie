import {
  AutoMovieEngineHingedArmSwivel,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  IAutoMovieAngleRange,
  IAutoMovieAxisFrame,
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanArmSwivelChain } from "./IHumanArmSwivelChain";

/**
 * Prepare an arm's hinged chain about its elbow.
 *
 * The swivel turns the elbow about the shoulder-to-end line and leaves the end
 * where it is (Tolani, Goswami and Badler 2000, section 3.2).
 */
export function prepareHumanArmSwivelChain(
  setup: IAutoMovieMotionHumanArmGeometry.ISetup,
): IHumanArmSwivelChain {
  const hinge: IAutoMovieVector3 = setup.basis(
    setup.bones.lower,
    "contact swivel",
  ).flexion;
  const flexion: IAutoMovieAxisFrame | undefined =
    AutoMovieEngineHumanoidRestFrame[setup.bones.lower]?.flexion;
  const rigAngle: ReturnType<
    typeof AutoMovieEngineKinematics.prepareToRigAngle
  > = AutoMovieEngineKinematics.prepareToRigAngle(flexion);
  const bound: IAutoMovieAngleRange | null | undefined =
    setup.constraint.lower?.flexion;
  const low: number | null = rigAngle(bound?.min ?? null);
  const high: number | null = rigAngle(bound?.max ?? null);
  const rad: number = Math.PI / 180;
  return {
    hinge,
    sign: flexion?.sign ?? 1,
    neutral: flexion?.neutral ?? 0,
    rigAngle,
    range:
      low === null || high === null
        ? undefined
        : { min: Math.min(low, high) * rad, max: Math.max(low, high) * rad },
    chain: (endOffset: IAutoMovieVector3) =>
      AutoMovieEngineHingedArmSwivel.prepare({
        midOffset: setup.rest.lower.translation,
        midRest: setup.rest.lower.rotation,
        hinge,
        endOffset,
      }),
  };
}
