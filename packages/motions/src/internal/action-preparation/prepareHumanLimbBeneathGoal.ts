import { AutoMovieEngineRigidTransform } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareFrameHumanBone } from "../../internal/action-preparation/prepareFrameHumanBone";
import { preparePlaceHumanBeneath } from "../../internal/action-preparation/preparePlaceHumanBeneath";
import { prepareReadPreparedLimbFrame } from "../prepared-track-sampling/prepareReadPreparedLimbFrame";
import type { IHumanLimbBeneath } from "../reach-placement/IHumanLimbBeneath";
import type { IHumanLimbBeneathGoal } from "../reach-placement/IHumanLimbBeneathGoal";
import { prepareHumanFrame } from "../../authoring/internal/prepareHumanFrame";

/*
 * The goal a part beneath holds a limb at: a limb track's curves read at the
 * second, and its input's frame read as the evaluator reads it, its delay
 * behind; for a posture's goal, where the parts beneath place the limb's end.
 */
export function prepareHumanLimbBeneathGoal(
  context: IAutoMovieMotionHumanActionContext,
  beneath: Omit<IHumanLimbBeneath, "goal">,
): (t: number) => IHumanLimbBeneathGoal {
  const track: IAutoMovieMotionHumanPreparedLimb | undefined = beneath.track;
  if (track === undefined) {
    const effector: AutoMovieHumanoidBone =
      context.body.chains[beneath.limb]!.chain.effector;
    const place: ReturnType<typeof preparePlaceHumanBeneath> =
      preparePlaceHumanBeneath(context);
    const frame: ReturnType<typeof prepareFrameHumanBone> =
      prepareFrameHumanBone(context.body, effector);
    return (t: number): IHumanLimbBeneathGoal => {
      const end: IAutoMovieRigidTransform = frame(place(t));
      return {
        point: end.position,
        rotation: end.rotation,
        world: end.position,
      };
    };
  }
  const read: (t: number) => IAutoMovieRigidTransform =
    prepareReadPreparedLimbFrame(track);
  if (beneath.input === undefined)
    return (t: number): IHumanLimbBeneathGoal => {
    const { position: point, rotation }: IAutoMovieRigidTransform = read(t);
    return { point, rotation, world: point };
  };
  const at: (t: number) => IAutoMovieRigidTransform = prepareHumanFrame(
    context,
    beneath.input.target,
  )().at;
  const delay: number = beneath.input.delay ?? 0;
  return (t: number): IHumanLimbBeneathGoal => {
    const { position: point, rotation }: IAutoMovieRigidTransform = read(t);
    const frame: IAutoMovieRigidTransform = at(t - delay);
    return {
      point,
      rotation,
      frame,
      world: AutoMovieEngineRigidTransform.preparePoint(frame)(point),
    };
  };
}
