import {
  AutoMovieEngineMotionSecondary,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieRigidTransform,
  IAutoMovieSecondaryChain,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_KEY_FINEST } from "./HUMAN_KEY_FINEST";
import type { IHumanFollow } from "./IHumanFollow";
import { frameHumanBone } from "./frameHumanBone";
import { placeHumanBeneath } from "./placeHumanBeneath";
import { readHumanChainTip } from "./readHumanChainTip";

/*
 * A driven chain, its joints in the driver's frame as the window opens, its
 * driver read at knots as close as a body's motion resolves.
 */
export function prepareHumanFollowChain(
  context: IAutoMovieMotionHumanActionContext,
  props: IHumanFollow,
  opening: IAutoMovieSkeletonPoseResolution.IReading,
): IAutoMovieSecondaryChain.IPrepared {
  const driver: IAutoMovieRigidTransform = frameHumanBone(
    opening,
    props.driver,
  );
  const result:
    | IAutoMovieSecondaryChain.ISuccess
    | IAutoMovieSecondaryChain.IFailure =
    AutoMovieEngineMotionSecondary.prepare({
      root: AutoMovieEngineRigidTransform.localPoint(
        driver,
        frameHumanBone(opening, props.chain[0]!).position,
      ),
      joints: props.chain.map(
        (
          bone: AutoMovieHumanoidBone,
          i: number,
        ): IAutoMovieSecondaryChain.IJoint => ({
          tip: AutoMovieEngineRigidTransform.localPoint(
            driver,
            i + 1 < props.chain.length
              ? frameHumanBone(opening, props.chain[i + 1]!).position
              : readHumanChainTip(context.body, opening, bone),
          ),
          frequency: props.frequency,
          damping: props.damping,
          gravity: 0,
          radius: 0,
        }),
      ),
      anchor: (seconds: number): IAutoMovieTransform => {
        const at: IAutoMovieRigidTransform = frameHumanBone(
          placeHumanBeneath(context, seconds),
          props.driver,
        );
        return {
          translation: at.position,
          rotation: at.rotation,
          scale: { x: 1, y: 1, z: 1 },
        };
      },
      from: props.window.from,
      to: props.window.to,
      step: HUMAN_KEY_FINEST,
    });
  if (result.success === false)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "chain",
      value: props.chain,
      reason: `the chain cannot follow: ${result.reason}`,
      fix: "name bones whose tips lie apart from their bases",
    });
  return result.value;
}
