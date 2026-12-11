import type { IAutoMovieMotionHumanArmClearance } from "@automovie/interface";

import { prepareDecodeHumanArm } from "../../arm-placement/prepareDecodeHumanArm";
import type { IHolds } from "../clearance/human-arm-seed/IHolds";
import { prepareHolds } from "../clearance/human-arm-seed/prepareHolds";
import type { IAdmittedHumanArmTrajectory } from "./IAdmittedHumanArmTrajectory";
import { prepareLaidHumanArmTrajectory } from "./prepareLaidHumanArmTrajectory";

/** Fit the constrained stations and lay the free intervals between them. */
export function prepareUnseededHumanArmTrajectory(
  prepared: Parameters<typeof prepareLaidHumanArmTrajectory>[0],
  proposed: readonly (readonly (readonly number[])[])[] | undefined,
): IAdmittedHumanArmTrajectory {
  const { problem, context }: typeof prepared = prepared;
  const pinned: IHolds = prepareHolds(problem, context)(proposed);
  const held = context.setups.map((setup, a) => {
    const decode: ReturnType<typeof prepareDecodeHumanArm> =
      prepareDecodeHumanArm(setup);
    return context.times.map(
      (_time: number, k: number): IAutoMovieMotionHumanArmClearance.IArm | undefined => {
        const pose: number[][] | undefined = pinned[k];
        return pose === undefined ? undefined : decode(pose[a]!);
      },
    );
  });
  return prepareLaidHumanArmTrajectory(prepared, held, 1, undefined);
}
