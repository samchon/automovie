import {
  AutoMovieHumanoidBone,
  type IAutoMoviePose,
  type IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { prepareChainFitWorkspace } from "../motion-chain/prepareChainFitWorkspace";
import { prepareSolveChainFit } from "../motion-chain/prepareSolveChainFit";
import type { IContactEffector } from "./IContactEffector";
import type { IContactPoint } from "./IContactPoint";
import type { ICorrectFrameFixed } from "./ICorrectFrameFixed";
import type { ICorrectFrameMoment } from "./ICorrectFrameMoment";
import type { ICorrectedFrame } from "./ICorrectedFrame";
import type { IEffectorResidual } from "./IEffectorResidual";
import type { IFramePin } from "./IFramePin";
import { NOOP_EPSILON } from "./NOOP_EPSILON";
import { prepareEffectors } from "./prepareEffectors";

/**
 * Prepare the correction of keyframes on one rig.
 * Returns: The re-solve of one keyframe's pinned limbs, with each effector's
 * residual. A limb already on its pin, or one whose chain is geometrically
 * degenerate, is left exactly as authored.
 */
export function prepareCorrectFrame(
  fixed: ICorrectFrameFixed,
): (moment: ICorrectFrameMoment) => ICorrectedFrame {
  const { effectors, skeleton, topology, jointAxes, restFrames } = fixed;
  const resolve: (pose: IAutoMoviePose) => (IContactPoint | undefined)[] =
    prepareEffectors(
      skeleton,
      topology,
      jointAxes,
      restFrames,
      effectors.map(
        ({ effector }: IContactEffector): AutoMovieHumanoidBone => effector,
      ),
    );
  return (moment: ICorrectFrameMoment): ICorrectedFrame => {
    const { keyframe, pins } = moment;
    if (pins.length === 0) return { keyframe, residuals: [] };

    let pose: IAutoMoviePose = keyframe.pose;
    let resolved: (IContactPoint | undefined)[] = resolve(pose);
    for (const { place, target } of pins) {
      const { bone, chain }: IContactEffector = effectors[place]!;
      const current: IAutoMovieVector3 = resolved[bone]!.worldPosition;
      if (AutoMovieEngineVector3.distance(current, target) <= NOOP_EPSILON)
        continue;
      const fitted: IAutoMoviePose = prepareSolveChainFit(
        prepareChainFitWorkspace(
          {
            skeleton,
            pose,
            chain,
            topology,
            jointAxes,
            restFrames,
            referencePose: moment.referencePose,
          },
          undefined,
        ),
      )(target).pose;
      if (fitted === pose) continue;
      pose = fitted;
      resolved = resolve(pose);
    }

    return {
      keyframe: pose === keyframe.pose ? keyframe : { ...keyframe, pose },
      residuals: pins.map(
        ({ place, target }: IFramePin): IEffectorResidual => ({
          place,
          residual: AutoMovieEngineVector3.distance(
            resolved[effectors[place]!.bone]!.worldPosition,
            target,
          ),
        }),
      ),
    };
  };
}
