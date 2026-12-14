import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IHumanHoldSeat } from "../assisted-transitions/IHumanHoldSeat";
import { prepareHumanHoldCarrier } from "../assisted-transitions/prepareHumanHoldCarrier";
import { solveHumanHoldSeat } from "../assisted-transitions/solveHumanHoldSeat";

/**
 * The offset that puts a hand's prop on the socket it is set exactly on as the
 * hand's span ends; none for a span that ends otherwise.
 */
export function solveHumanHoldArrival(
  input: IHumanHoldSeat,
): IAutoMovieRigidTransform | undefined {
  const { state, grips, grip: w }: IHumanHoldSeat = input;
  const next: IAutoMovieMotionHumanPerformanceState.IGrip | undefined =
    w.bone === undefined && w.mount === undefined
      ? grips.find(
          (g: IAutoMovieMotionHumanPerformanceState.IGrip): boolean =>
            g.mount?.seated === true && Math.abs(g.start - w.end) <= 1e-6,
        )
      : undefined;
  if (next === undefined || w.end <= w.start) return undefined;
  const path: readonly IAutoMovieMotionHumanPerformanceState.IMountVisit[] = [
    ...input.path,
    { subject: input.prop, time: input.time },
  ];
  const hand: IAutoMovieRigidTransform = prepareHumanHoldCarrier(state, w)(
    w.end,
    undefined,
    path,
  );
  const receiving: IAutoMovieRigidTransform = prepareHumanHoldCarrier(
    state,
    next,
  )(next.start, undefined, path);
  const set: IAutoMovieRigidTransform = solveHumanHoldSeat({
    ...input,
    grip: next,
  });
  const inverse: IAutoMovieQuaternion = AutoMovieCoreQuaternion.inverse(
    hand.rotation,
  );
  return {
    position: AutoMovieCoreQuaternion.rotateVector(
      inverse,
      AutoMovieCoreVector3.subtract(
        AutoMovieCoreVector3.add(
          receiving.position,
          AutoMovieCoreQuaternion.rotateVector(
            receiving.rotation,
            set.position,
          ),
        ),
        hand.position,
      ),
    ),
    rotation: AutoMovieCoreQuaternion.multiply(
      inverse,
      AutoMovieCoreQuaternion.multiply(receiving.rotation, set.rotation),
    ),
  };
}
