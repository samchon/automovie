import type {
  IAutoMovieHingedArmSpan,
  IAutoMovieHingedArmSwivel,
  IAutoMovieHingedChainGeometry,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHingedArmSpan } from "../../hinged-arm-fit/prepareHingedArmSpan";
import {
  inverse as inverseQuaternion,
  multiply,
  rotateVector,
} from "../../rotation/quaternion";
import { axisAngle } from "../../rotation/quaternion/axisAngle";
import { length, normalize, subtract } from "../../vectors/vector3";
import type { IAimedHingedSwivel } from "./IAimedHingedSwivel";
import type { IAimedHingedSwivelResult } from "./IAimedHingedSwivelResult";
import type { IHingedArmSwivelChain } from "./IHingedArmSwivelChain";
import type { IHingedArmSwivelPoseResult } from "./IHingedArmSwivelPoseResult";
import type { IHingedSwivelBranchStops } from "./IHingedSwivelBranchStops";
import { poseHingedSwivelBranch } from "./poseHingedSwivelBranch";
import { prepareAimedHingedSwivel } from "./prepareAimedHingedSwivel";
import { prepareHingedSwivelBranchStops } from "./prepareHingedSwivelBranchStops";

export function prepareHingedArmSwivel(
  source: IHingedArmSwivelChain,
): (
  upper: IAutoMovieHingedChainGeometry["upper"],
) => IAutoMovieHingedArmSwivel.IPrepared {
  const chain: IHingedArmSwivelChain = {
    midOffset: { ...source.midOffset },
    midRest: { ...source.midRest },
    endOffset: { ...source.endOffset },
    hinge: { ...source.hinge },
  };
  const span: IAutoMovieHingedArmSpan.ISpan = prepareHingedArmSpan(chain);
  const branchStops: IHingedSwivelBranchStops = prepareHingedSwivelBranchStops(
    span,
  );
  const aimed: IAimedHingedSwivel = prepareAimedHingedSwivel(
    chain,
    span.geometry === null ? normalize(chain.hinge) : span.geometry.hinge,
  );
  return (
    root: IAutoMovieHingedChainGeometry["upper"],
  ): IAutoMovieHingedArmSwivel.IPrepared => {
    const origin: IAutoMovieVector3 = { ...root.worldPosition };
    const inverse: IAutoMovieQuaternion = inverseQuaternion(root.worldRotation);
    return {
      target: (
        point: IAutoMovieVector3,
        range?: IAutoMovieHingedChainGeometry["range"],
      ): IAutoMovieHingedArmSwivel.IPreparedTarget => {
        const delta: IAutoMovieVector3 = subtract(
          point,
          origin,
        );
        const distance: number = length(delta);
        const goal: IAutoMovieVector3 =
          rotateVector(inverse, delta);
        const limits: IAutoMovieHingedChainGeometry["range"] =
          range === undefined ? undefined : { ...range };
        return {
          branches: (): IAutoMovieHingedArmSwivel.IStop[] | null =>
            branchStops(distance, limits),
          pose: (
            theta: number,
          ): ((swivel: number) => IHingedArmSwivelPoseResult) =>
            poseHingedSwivelBranch(aimed(theta, goal)),
          harmonic: (theta: number): IAutoMovieHingedArmSwivel.IHarmonic => {
            const branch: IAimedHingedSwivelResult = aimed(theta, goal);
            const { lower, line, aim }: IAimedHingedSwivelResult = branch;
            const axis: IAutoMovieQuaternion = axisAngle(line, 180);

            // The pure generator has scalar zero algebraically; do not
            // leak floating cos(pi/2) from an evaluated pose into it.
            axis.w = 0;
            return {
              lower,
              cosine: aim,
              sine: multiply(aim, axis),
              pose: (): ((swivel: number) => IHingedArmSwivelPoseResult) =>
                poseHingedSwivelBranch(branch),
            };
          },
        };
      },
    };
  };
}
