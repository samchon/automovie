import type { AutoMovieCoreGarmentRetention as Retention } from "../../garment/AutoMovieCoreGarmentRetention";
import { refuseGeometry } from "../geometry-result/refuseGeometry";

/**
 * Coulomb sliding in the translating cylinder frame. Under constant load
 * velocity can reach zero once. Split there to capture sticking or reversal
 * without stepping through the event.
 */
export function advanceBand(
  mass: number,
  width: number,
  radial: number,
  state: Retention.IState,
  interval: Retention.IInterval,
): Retention.Result<Retention.IObservation> {
  const { load, acceleration, duration, friction, pinned } = interval;
  const drive: number = load - mass * acceleration;
  const limit: number = friction * radial;
  if (!(duration > 0 && friction >= 0 &&
        [state.slip, state.velocity, duration, friction, limit, drive].every(Number.isFinite)))
    return refuseGeometry("measurement", "Invalid band state or interval", { value: interval });
  if (pinned && state.velocity !== 0)
    return refuseGeometry("measurement", "Pinning a moving band requires an impulse", { value: state.velocity });
  let slip: number = state.slip;
  let velocity: number = state.velocity;
  let travel: number = 0;
  let impulse: number = 0;
  function slide(force: number, seconds: number): void {
    const change: number = (drive + force) / mass * seconds;
    const distance: number = (velocity + change / 2) * seconds;
    slip += distance;
    travel += Math.abs(distance);
    velocity += change;
    impulse += force * seconds;
  }
  if (!pinned) {
    let remaining: number = duration;
    if (velocity !== 0) {
      const force: number = -Math.sign(velocity) * limit;
      const rate: number = (drive + force) / mass;
      const stop: number = rate === 0 ? Infinity : -velocity / rate;
      if (stop > 0 && stop <= remaining) {
        slide(force, stop);
        velocity = 0;
        remaining -= stop;
      } else {
        slide(force, remaining);
        remaining = 0;
      }
    }
    if (remaining > 0)
      slide(-Math.sign(drive) * Math.min(Math.abs(drive), limit), remaining);
  }
  const mean: number = impulse / duration;
  if (![slip, velocity, travel, mean].every(Number.isFinite))
    return refuseGeometry("measurement", "Unrepresentable migration or contact impulse");
  return {
    success: true,
    value: {
      slip,
      velocity,
      travel,
      friction: mean,
      support: pinned ? -drive : 0,
      coverage: Math.max(0, 1 - Math.abs(slip) / width),
    },
  };
}
