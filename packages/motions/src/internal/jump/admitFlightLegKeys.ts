import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

import { prepareAssembleHumanPosture } from "../body-kinematics/prepareAssembleHumanPosture";
import { prepareAdmitHumanLimbReach } from "../limb-chain-placement/prepareAdmitHumanLimbReach";

/** Admit the fixed support geometry at the root path's phase boundaries. */
export function admitFlightLegKeys(
  context: IAutoMovieMotionHumanActionContext,
  read: (t: number) => IAutoMovieMotionHumanPosture,
  times: readonly number[],
): void {
  const { body }: IAutoMovieMotionHumanActionContext = context;
  const assemble: ReturnType<typeof prepareAssembleHumanPosture> = prepareAssembleHumanPosture(
    body,
  );
  const admitLeft: ReturnType<typeof prepareAdmitHumanLimbReach> = prepareAdmitHumanLimbReach(
    body,
    "leftLeg",
  );
  const admitRight: ReturnType<typeof prepareAdmitHumanLimbReach> = prepareAdmitHumanLimbReach(
    body,
    "rightLeg",
  );
  for (const time of times) {
    const key: IAutoMovieMotionHumanPosture = read(time);
    const pose: IAutoMoviePose = assemble({ ...key, limbs: {} }).pose;
    admitLeft(pose, { ...key.limbs.leftLeg!, reach: "exact" });
    admitRight(pose, { ...key.limbs.rightLeg!, reach: "exact" });
  }
}
