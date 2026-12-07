import type {
  IStaggerCaptureDistanceInput,
} from "./stagger-capture-distance/IStaggerCaptureDistanceInput";

/**
 * The N-step capture distance in closed form, metres by step count.
 *
 * Koolen et al. 2012 (Int J Robot Res 31:1094, eqs. 13, 25, 26): with
 * `q = e^(-omega0 T_s)` per step time `T_s`, an extrapolated centre of mass
 * within `d_N = r + l q (1 − q^N) / (1 − q)` of the stance ankle is caught in
 * N later steps, `r` the base's reach from the ankle and `l` the longest
 * step. The first step, after its own time `T_1`, gives
 * `r + (l − r + d_(N−1)) e^(-omega0 T_1)`. No step is the base's own reach.
 *
 * @param props The pendulum's frequency, the base's reach, the longest step,
 *   the step time and the first step's time.
 * @returns The capture distance by step count, metres.
 */
export function staggerCaptureDistance(
  props: IStaggerCaptureDistanceInput,
): (steps: number) => number {
  const { w, reach, longest, step, first }: IStaggerCaptureDistanceInput =
    props;
  const q: number = Math.exp(-w * step);
  const firstDecay: number = Math.exp(-w * Math.max(0, first));
  const advance: number = longest * q;
  const remaining: number = 1 - q;
  const difference: number = longest - reach;
  function later(n: number): number {
    return n <= 0 ? reach : reach + (advance * (1 - q ** n)) / remaining;
  }
  return (steps: number): number =>
    steps <= 0
      ? reach
      : reach +
        (difference + later(steps - 1)) * firstDecay;
}
