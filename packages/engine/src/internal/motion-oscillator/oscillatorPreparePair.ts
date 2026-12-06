import type { IAutoMovieMotionOscillator, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { prepareDampedOscillator } from "../secondary-motion/damped-oscillator/prepareDampedOscillator";

import { omega } from "./omega";
import { ZERO } from "../vectors/vector3/ZERO";

/**
 * Prepare the reciprocal response of two masses joined by a linear spring.
 */
export function oscillatorPreparePair(
  props: IAutoMovieMotionOscillator.IPair,
): IAutoMovieMotionOscillator.IPairResponse {
  const { first, second, damping }: IAutoMovieMotionOscillator.IPair = props;
  if (first.mass <= 0 || second.mass <= 0)
    throw new Error(
      "AutoMovieEngineMotionOscillator: both spring masses must be positive",
    );

  const w: number = omega(props);
  const scale: number = Math.max(first.mass, second.mass);
  const firstWeight: number = first.mass === scale ? 1 : first.mass / scale;
  const secondWeight: number = second.mass === scale
    ? 1
    : second.mass / scale;
  const totalWeight: number = firstWeight + secondWeight;
  const firstShare: number = firstWeight / totalWeight;
  const secondShare: number = secondWeight / totalWeight;
  const centre: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
    AutoMovieEngineVector3.scale(first.value, firstShare),
    second.value,
    secondShare,
  );
  const velocity: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
    AutoMovieEngineVector3.scale(first.rate, firstShare),
    second.rate,
    secondShare,
  );
  const restOffset: IAutoMovieVector3 = { ...props.restOffset };
  const state: IAutoMovieMotionOscillator.IState = {
    value: AutoMovieEngineVector3.subtract(
      AutoMovieEngineVector3.subtract(second.value, first.value),
      restOffset,
    ),
    rate: AutoMovieEngineVector3.subtract(second.rate, first.rate),
  };
  const relative: (t: number) => IAutoMovieMotionOscillator.IState =
    prepareDampedOscillator(w, damping)(state, ZERO, ZERO);
  return {
    extensionBound: Math.hypot(
      AutoMovieEngineVector3.length(state.value),
      AutoMovieEngineVector3.length(state.rate) / w,
    ),
    at(t: number): IAutoMovieMotionOscillator.IPairSample {
      const { value, rate }: IAutoMovieMotionOscillator.IState = relative(t);
      const offset: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        restOffset,
        value,
      );
      const position: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
        centre,
        velocity,
        t,
      );
      return {
        first: {
          value: AutoMovieEngineVector3.addScaled(
            position,
            offset,
            -secondShare,
          ),
          rate: AutoMovieEngineVector3.addScaled(velocity, rate, -secondShare),
        },
        second: {
          value: AutoMovieEngineVector3.addScaled(
            position,
            offset,
            firstShare,
          ),
          rate: AutoMovieEngineVector3.addScaled(velocity, rate, firstShare),
        },
      };
    },
  };
}
