import type {
  IAutoMoviePhysicalRecoveryState,
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieSamplePhysicalTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieCorePhysicalBalanceTypes } from "../../physics/dynamics/AutoMovieCorePhysicalBalanceTypes";
import type { AutoMovieCorePhysics } from "../../physics/dynamics/AutoMovieCorePhysics";
import type { IAutoMovieCorePhysicalBinding } from "../../physics/constraint/IAutoMovieCorePhysicalBinding";
import { preparePhysicalAuthoredCenter } from "../physical-ownership/preparePhysicalAuthoredCenter";
import type { IPhysicalSpanPosePlacedLimb } from "./IPhysicalSpanPosePlacedLimb";
import { preparePhysicalSpanPoseLimbs } from "./preparePhysicalSpanPoseLimbs";

export function preparePhysicalSpanPoseHand(
  bound: IAutoMovieCorePhysicalBinding,
  body: IAutoMoviePhysicalSimulationInput.IBody,
): (
  state: IAutoMoviePhysicalRecoveryState | undefined,
  goals: Readonly<Record<string, IAutoMovieSamplePhysicalTarget.IResult>>,
  t: number,
) => void {
  const at: number = bound.ids.indexOf(body.id);
  const center: ReturnType<
    typeof AutoMovieCorePhysics.preparePhysicalAuthoredCenter
  > = preparePhysicalAuthoredCenter(body.profile);
  const limbs: readonly IPhysicalSpanPosePlacedLimb[] = preparePhysicalSpanPoseLimbs(
    body,
  );
  return (
    state: IAutoMoviePhysicalRecoveryState | undefined,
    goals: Readonly<Record<string, IAutoMovieSamplePhysicalTarget.IResult>>,
    t: number,
  ): void => {
    const held = bound.spans[at];
    if (!state?.span || !held || held.input !== state.span || held.handed)
      return;
    if (t < held.span.end) return;
    held.handed = true;
    if (!held.started) return;
    const last: AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanSample =
      held.span.sample(held.span.end);
    const authored = center(goals);
    state.rootOffset = {
      x: last.center.x - authored.center.x,
      y: 0,
      z: last.center.z - authored.center.z,
    };
    const offsets: Record<string, IAutoMovieVector3> = Object.assign(
      Object.create(null),
      state.offsets,
    );
    for (const { limb, endpoint } of limbs) {
      const place: IAutoMovieVector3 | undefined = Object.hasOwn(
        last.feet,
        limb.bone,
      )
        ? last.feet[limb.bone]
        : undefined;
      const goal: IAutoMovieSamplePhysicalTarget.IResult | undefined =
        goals[limb.bone];
      if (!place || !goal) continue;
      const now: IAutoMovieVector3 = endpoint(goal.pose);
      offsets[limb.bone] = { x: place.x - now.x, y: 0, z: place.z - now.z };
    }
    state.offsets = offsets;
    state.desired = undefined;
    state.swing = undefined;
    state.seating = undefined;
    state.icp = undefined;
    state.revision = (state.revision ?? 0) + 1;
  };
}
