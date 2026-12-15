import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IFixedHumanHandover } from "../action-preparation/IFixedHumanHandover";
import type { IFixedHumanPlan } from "../action-preparation/IFixedHumanPlan";
import { prepareFixedHumanPlan } from "../action-preparation/prepareFixedHumanPlan";
import type { IFitted } from "../body-kinematics/prepare-human-grasp-search/IFitted";
import type { IStages } from "../body-kinematics/prepare-human-grasp-search/IStages";

/** Only the common stance shares its unchanged joint rows between candidates. */
export function prepareFixedGraspPlacements(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  posture: IAutoMovieMotionHumanPosture,
  bend: IAutoMovieVector3,
): Pick<IStages, "placement"> {
  const handover: IFixedHumanHandover | undefined = context.handover;
  const fixed: IFixedHumanHandover["fixed"] = handover?.fixed;
  if (
    fixed === undefined || posture !== context.entry.posture ||
    posture.rotation !== undefined || posture.digits !== undefined ||
    context.carrier !== undefined || context.stops !== undefined
  ) return {};
  const slots: IFixedHumanPlan<IAutoMovieResult.ISuccess<IFitted>>[] =
    (fixed.placements ??= []);
  let index: number = 0;
  return {
    placement: (
      { point, rotation }: IAutoMovieMotionHumanHand.IWrist,
      fit: () => IFitted,
    ): IFitted => {
      const inputs: readonly unknown[] = [
        side, bend.x, bend.y, bend.z,
        point.x, point.y, point.z,
        rotation.x, rotation.y, rotation.z, rotation.w,
      ];
      const { value }: IAutoMovieResult.ISuccess<IFitted> = prepareFixedHumanPlan(
        context,
        slots[index++] ??= {},
        inputs,
        (): IAutoMovieResult.ISuccess<IFitted> => ({ success: true, value: fit() }),
      );
      // The closing hand may expose the displayed wrist to the next action.
      return {
        ...value,
        shown: { point: { ...value.shown.point }, rotation: { ...value.shown.rotation } },
      };
    },
  };
}
