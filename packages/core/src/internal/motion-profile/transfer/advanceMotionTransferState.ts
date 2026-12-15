import type { AutoMovieCoreMotionProfile as Profile } from "../../../motion/evaluation/AutoMovieCoreMotionProfile";

/** Integrate a state under constant jerk for some seconds, as Ruckig's `integrate`. */
export function advanceMotionTransferState(
  state: Profile.ITransferState,
  jerk: number,
  seconds: number,
): Profile.ITransferState {
  return {
    value: state.value + seconds *
      (state.rate + seconds * (state.acceleration / 2 + seconds * jerk / 6)),
    rate: state.rate + seconds * (state.acceleration + seconds * jerk / 2),
    acceleration: state.acceleration + seconds * jerk,
  };
}
