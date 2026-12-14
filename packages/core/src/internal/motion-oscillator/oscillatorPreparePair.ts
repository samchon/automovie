import type {
  IAutoMovieMotionOscillator,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreVector3 } from "../../math/AutoMovieCoreVector3";
import { prepareDampedOscillator } from "../secondary-motion/damped-oscillator/prepareDampedOscillator";
import { ZERO } from "../vectors/vector3/ZERO";
import { omega } from "./omega";

/**
 * Prepare the reciprocal response of two masses joined by a linear spring.
 */
export function oscillatorPreparePair(
  props: IAutoMovieMotionOscillator.IPair,
): IAutoMovieMotionOscillator.IPairResponse {
  const { first, second, damping }: IAutoMovieMotionOscillator.IPair = props;
  if (first.mass <= 0 || second.mass <= 0)
    throw new Error(
      "AutoMovieCoreMotionOscillator: both spring masses must be positive",
    );

  const w: number = omega(props);
  const scale: number = Math.max(first.mass, second.mass);
  const firstWeight: number = first.mass === scale ? 1 : first.mass / scale;
  const secondWeight: number = second.mass === scale ? 1 : second.mass / scale;
  const totalWeight: number = firstWeight + secondWeight;
  const firstShare: number = firstWeight / totalWeight;
  const secondShare: number = secondWeight / totalWeight;
  const centre: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
    AutoMovieCoreVector3.scale(first.value, firstShare),
    second.value,
    secondShare,
  );
  const velocity: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
    AutoMovieCoreVector3.scale(first.rate, firstShare),
    second.rate,
    secondShare,
  );
  const restOffset: IAutoMovieVector3 = { ...props.restOffset };
  const state: IAutoMovieMotionOscillator.IState = {
    value: AutoMovieCoreVector3.subtract(
      AutoMovieCoreVector3.subtract(second.value, first.value),
      restOffset,
    ),
    rate: AutoMovieCoreVector3.subtract(second.rate, first.rate),
  };
  const relative: (t: number) => IAutoMovieMotionOscillator.IState =
    prepareDampedOscillator(w, damping)(state, ZERO, ZERO);
  return {
    extensionBound: Math.hypot(
      AutoMovieCoreVector3.length(state.value),
      AutoMovieCoreVector3.length(state.rate) / w,
    ),
    at(t: number): IAutoMovieMotionOscillator.IPairSample {
      const { value, rate }: IAutoMovieMotionOscillator.IState = relative(t);
      const offset: IAutoMovieVector3 = AutoMovieCoreVector3.add(
        restOffset,
        value,
      );
      const position: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
        centre,
        velocity,
        t,
      );
      return {
        first: {
          value: AutoMovieCoreVector3.addScaled(
            position,
            offset,
            -secondShare,
          ),
          rate: AutoMovieCoreVector3.addScaled(velocity, rate, -secondShare),
        },
        second: {
          value: AutoMovieCoreVector3.addScaled(position, offset, firstShare),
          rate: AutoMovieCoreVector3.addScaled(velocity, rate, firstShare),
        },
      };
    },
  };
}
