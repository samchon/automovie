import { AutoMovieEngineRigidTransform } from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieRigidTransform,
  IAutoMovieSeededChainFit,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareFitHumanLimb } from "../../posture/internal/fitHumanLimb";
import type { IHumanLimbKey } from "./IHumanLimbKey";
import type { IHumanLimbTrackKeys } from "./IHumanLimbTrackKeys";
import { prepareFrameHumanBone } from "./frameHumanBone";
import { worldHumanLimbGoal } from "./worldHumanLimbGoal";

/*
 * One key's fit, its goal carried from the input's frame into the world. A fit
 * that refuses refuses the track with the same refusal, its axis prefixed by
 * the key's index; a fit with no seed (a chain that is not hinged) is refused
 * as `reach`.
 */
export function prepareFitHumanLimbKey(
  props: Pick<
    IHumanLimbTrackKeys,
    "input" | "limb" | "body" | "work" | "command"
  >,
): (key: IHumanLimbKey, index: number) => IFittedHumanLimbKey {
  const { input, limb, body, command }: typeof props = props;
  const fit: ReturnType<typeof prepareFitHumanLimb> =
    prepareFitHumanLimb(body, limb);
  let wrist: ReturnType<typeof prepareFrameHumanBone> | undefined;
  return (key: IHumanLimbKey, index: number): IFittedHumanLimbKey => {
    if (input !== undefined && key.frame === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: `keys[${index}].frame`,
        value: undefined,
        reason: `the ${limb} goal is in input "${input}", whose frame the key lacks`,
        fix: "give each key the input's world frame at its second",
      });
    const goal: IAutoMovieHumanLimbGoal =
      key.frame === undefined
        ? key.goal
        : worldHumanLimbGoal(key.frame, key.goal);
    props.work?.({ kind: "fit", operation: "fitHumanLimb", command });
    try {
      const fitted: IAutoMovieSeededChainFit = fit(
        key.pose,
        goal,
        key.placed ?? [],
      );
      if (fitted.seed !== null) {
        if (key.retainFittedWrist !== true) return fitted.seed;
        const read: ReturnType<typeof prepareFrameHumanBone> =
          (wrist ??= prepareFrameHumanBone(body, body.chains[limb]!.chain.effector));
        const world: IAutoMovieRigidTransform = read(
          body.poseResolution.read(fitted.pose),
        );
        return {
          ...fitted.seed,
          wrist:
            key.frame === undefined
              ? world
              : AutoMovieEngineRigidTransform.prepareRelative(key.frame)(world),
        };
      }
    } catch (error) {
      if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
      throw new AutoMovieMotionHumanRefusal({
        kind: error.kind,
        axis: `keys[${index}].${error.axis}`,
        value: error.value,
        feasible: error.feasible,
        reason: error.reason,
        fix: error.fix,
      });
    }
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: `keys[${index}].goal`,
      value: goal.point,
      reason: `the ${limb} took no swivel at its key: its chain is not hinged or is degenerate there`,
      fix: "move the goal within the limb's reach, off its root",
    });
  };
}

/* A fit seed, with its wrist in key coordinates for a material contact. */
interface IFittedHumanLimbKey extends IAutoMovieSwivelSeed {
  wrist?: IAutoMovieRigidTransform;
}
