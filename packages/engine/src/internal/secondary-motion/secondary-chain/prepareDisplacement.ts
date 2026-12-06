import type {
  IAutoMovieSecondaryChain,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../../math/AutoMovieEngineVector3";
import { ZERO } from "../../vectors/vector3/ZERO";
import type { IState as IDampedOscillatorState } from "../damped-oscillator/IState";
import { prepareDampedOscillator } from "../damped-oscillator/prepareDampedOscillator";
import type { IJoint } from "./IJoint";
import type { IKnot } from "./IKnot";
import type { IKnotStep } from "./IKnotStep";
import type { prepareAcceleration } from "./prepareAcceleration";
import { prepareGravity } from "./prepareGravity";

/**
 * A segment's knot drives and the states they carry it through.
 */
export function prepareDisplacement(
  joint: IAutoMovieSecondaryChain.IJoint,
  place: (frame: IAutoMovieTransform) => IAutoMovieVector3,
  knots: readonly IKnot[],
  spans: readonly IKnotStep[],
  prepareCarriageAcceleration: ReturnType<typeof prepareAcceleration>,
  windAt: IAutoMovieSecondaryChain.IProps["wind"],
): IJoint["displacement"] {
  const count: number = knots.length - 1;
  const omega: number = 2 * Math.PI * joint.frequency;
  const windScale: number =
    windAt === undefined || joint.damping === 0
      ? 0
      : 2 * (joint.damping * omega);
  let airflow: IAutoMovieVector3[] | undefined;
  const carriage: IAutoMovieVector3[] = knots.map(
    ({ time, anchor, centre }: IKnot): IAutoMovieVector3 => {
      const tip: IAutoMovieVector3 = place(anchor);
      if (windAt !== undefined && windScale !== 0) {
        const velocity: IAutoMovieVector3 = windAt(tip, time);
        (airflow ??= []).push(
          AutoMovieEngineQuaternion.rotateVector(centre.inverse, velocity),
        );
      }
      return AutoMovieEngineQuaternion.rotateVector(
        centre.inverse,
        AutoMovieEngineVector3.subtract(tip, centre.translation),
      );
    },
  );
  const acceleration: (knot: number) => IAutoMovieVector3 =
    prepareCarriageAcceleration(carriage);
  const pullAt: (knot: number) => IAutoMovieVector3 = prepareGravity(
    knots,
    joint.gravity,
  );
  const drives: IAutoMovieVector3[] = knots.map(
    (_: IKnot, knot: number): IAutoMovieVector3 => {
      const drive: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        pullAt(knot),
        acceleration(knot),
      );
      const air: IAutoMovieVector3 | undefined = airflow?.[knot];
      return air === undefined || (air.x === 0 && air.y === 0 && air.z === 0)
        ? drive
        : AutoMovieEngineVector3.addScaled(drive, air, windScale);
    },
  );
  const prepareResponse: (
    state: IDampedOscillatorState,
    alpha: IAutoMovieVector3,
    beta: IAutoMovieVector3,
  ) => (t: number) => IDampedOscillatorState = prepareDampedOscillator(
    omega,
    joint.damping,
  );
  const intervals: ((t: number) => IDampedOscillatorState)[] = [];
  // The chain starts at rest under its gravity alone, as if its anchor had been
  // still before, and settles under it after the last knot, as if the anchor
  // stopped there: a drive read past the interval is not the anchor's.
  const start: IDampedOscillatorState = {
    value: AutoMovieEngineVector3.scale(pullAt(0), 1 / (omega * omega)),
    rate: ZERO,
  };
  let state: IDampedOscillatorState = start;
  for (let knot: number = 0; knot < count; ++knot) {
    const { duration, inverse }: IKnotStep = spans[knot]!;
    const slope: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.subtract(drives[knot + 1]!, drives[knot]!),
      inverse,
    );
    const interval: (t: number) => IDampedOscillatorState = prepareResponse(
      state,
      drives[knot]!,
      slope,
    );
    intervals.push(interval);
    state = interval(duration);
  }
  intervals.push(prepareResponse(state, pullAt(count), ZERO));
  return (index: number, t: number): IAutoMovieVector3 =>
    index < 0 ? start.value : intervals[index]!(t).value;
}
