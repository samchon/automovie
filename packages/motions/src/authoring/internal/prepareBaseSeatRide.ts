import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMoviePose,
} from "@automovie/interface";

import {
  prepareLiveHumanLegGoal as prepareHumanLegGoal,
} from "../../compose/internal/prepareLiveHumanLegGoal";
import type { IHumanLimbKey } from "../../internal/prepared-tracks/IHumanLimbKey";
import type { IHumanPlan } from "../../internal/action-preparation/IHumanPlan";
import { prepareHumanLimbTrack } from "../../internal/prepared-tracks/prepareHumanLimbTrack";
import { prepareHumanPart } from "../../internal/action-preparation/prepareHumanPart";
import { prepareHumanPlan } from "../../internal/action-preparation/prepareHumanPlan";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";

/**
 * Keep the seated entry's existing ground plants while its seat moves.
 *
 * The carrying-frame split follows JoltPhysics 7f019b7,
 * Samples/Tests/Character/CharacterSpaceShipTest.cpp (MIT). Ground contact
 * remains independent of that frame, as in HumanSeesawRide.
 */
export function prepareBaseSeatRide(
  context: IAutoMovieMotionHumanActionContext,
  plan: IHumanPlan,
): IAutoMovieMotionHumanPreparedPart {
  const { entry, body }: IAutoMovieMotionHumanActionContext = context;
  if (entry.base.kind !== "seated") return prepareHumanPlan(plan);
  const seated: IAutoMovieMotionHumanPreparedPart = prepareHumanPlan({
    ...plan,
    base: entry.base,
  });
  const feet: readonly IAutoMovieMotionHumanEntryState.ISupport[] = entry.supports.filter(
    ({ part, kind, support }): boolean =>
      kind === "plant" && support.kind === "ground" &&
      ((part === "leftFoot" && entry.feet.left.planted) ||
        (part === "rightFoot" && entry.feet.right.planted)),
  );
  if (feet.length === 0) return seated;
  const times: readonly number[] = [0, plan.end];
  const samples: readonly IAutoMovieMotionHumanPosture[] = times.map(
    (time): IAutoMovieMotionHumanPosture => plan.posture(time),
  );
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body, ["hips", "leftUpperLeg", "rightUpperLeg"]);
  const poses: readonly IAutoMoviePose[] = samples.map(
    (posture): IAutoMoviePose => resolve({ ...posture, limbs: {} }).pose,
  );
  return prepareHumanPart({
    ...seated,
    tracks: [...seated.tracks, ...feet.map(track)],
    contacts: [...seated.contacts, ...feet.map(
      (foot): IAutoMovieMotionHumanPreparedContact => ({ ...foot, start: 0, end: 1 }),
    )],
  });

  function track({ part }: IAutoMovieMotionHumanEntryState.ISupport): ReturnType<typeof prepareHumanLimbTrack> {
    const side: AutoMovieHumanSide = part === "leftFoot" ? "left" : "right";
    const foot: IAutoMovieMotionHumanEntryState.IFoot = entry.feet[side];
    const goal: ReturnType<typeof prepareHumanLegGoal> = prepareHumanLegGoal(
      body,
      side,
    );
    return prepareHumanLimbTrack({
      start: 0,
      end: plan.end,
      body,
      limb: `${side}Leg`,
      command: "AutoMovieMotionHumanBase.ride",
      ...(context.work === undefined ? {} : { work: context.work }),
      keys: times.map(
        (time, i): IHumanLimbKey => ({
          type: "stop",
          time,
          pose: poses[i]!,
          goal: {
            ...goal(samples[i]!, foot, false),
            reach: "exact",
            rotation: foot.rotation,
          },
        }),
      ),
    });
  }
}
