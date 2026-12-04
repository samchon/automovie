import { AutoMovieEngineMotionProfile } from "@automovie/engine";

import { nclose } from "../../../../test/src/features/internal/nclose";

/**
 * Synchronize joint transfers with endpoint derivatives and bounds.
 *
 * Scenarios:
 *
 * 1. Signed axes share a one-second phase and replay after input edits.
 * 2. Moving endpoints skip blocked time. Independent axes may
 *    arrive early and bounds catch an interior extremum.
 */
export function test_engine_motion_profile_synchronization(): void {
  boundaryStates();
  blockedTime();
}

const start = 4;

function state(
  actual: AutoMovieEngineMotionProfile.ITransferState,
  value: number,
  rate: number,
  acceleration: number,
): void {
  if (!nclose(actual.value, value, 1e-9) ||
      !nclose(actual.rate, rate, 1e-9) ||
      !nclose(actual.acceleration, acceleration, 1e-9))
    throw new Error(
      `Expected state [${value}, ${rate}, ${acceleration}], read ${JSON.stringify(actual)}.`,
    );
}

function boundaryStates(): void {
  const rise = {
    from: { value: 0, rate: 0.5, acceleration: 0.5 },
    to: { value: 7 / 12, rate: 0.5, acceleration: -0.5 },
    rate: 1,
    acceleration: 1,
    jerk: 1,
  };
  const fall = {
    from: { value: 6, rate: -1, acceleration: -1 },
    to: { value: 6 - 7 / 6, rate: -1, acceleration: 1 },
    rate: 2,
    acceleration: 2,
    jerk: 2,
  };
  const transfer = AutoMovieEngineMotionProfile.transfer({
    start,
    joints: [rise, fall],
    synchronize: "phase",
  });
  if (!transfer.success) throw new Error(transfer.fix);
  const [firstArrival, secondArrival] = transfer.value.arrivals;
  if (!nclose(transfer.value.end, 5, 1e-9) ||
      !nclose(firstArrival, 5, 1e-9) || !nclose(secondArrival, 5, 1e-9))
    throw new Error("The one-unit acceleration change needs exactly one second.");

  const first = transfer.value.at(0);
  const second = transfer.value.at(1);
  state(second(4.5), 6 - 7 / 12, -1.25, 0);
  state(first(5), 7 / 12, 0.5, -0.5);
  state(first(4.5), 7 / 24, 0.625, 0);
  state(first(4), 0, 0.5, 0.5);
  state(second(6), 6 - 7 / 6, -1, 1);
  rise.from.rate = 0;
  state(first(4), 0, 0.5, 0.5);
  state(first(4.5), 7 / 24, 0.625, 0);

  const tooShort = AutoMovieEngineMotionProfile.transfer({
    start,
    duration: 0.75,
    joints: [fall],
  });
  if (tooShort.success || tooShort.type !== "duration" ||
      tooShort.feasible?.type !== "range" ||
      !nclose(tooShort.feasible.minimum ?? 0, 1, 1e-9))
    throw new Error("A short requested duration must give the physical minimum.");

  const skewed = AutoMovieEngineMotionProfile.transfer({
    start,
    synchronize: "phase",
    joints: [fall, { ...fall, to: { ...fall.to, rate: -0.75 } }],
  });
  if (skewed.success || skewed.type !== "phase")
    throw new Error("Different relative endpoint derivatives cannot share a phase.");
}

function blockedTime(): void {
  const loop = {
    from: { value: 0, rate: 1, acceleration: 0 },
    to: { value: 0, rate: 1, acceleration: 0 },
    rate: 1,
    acceleration: 1,
    jerk: 1,
  };
  const stationary = {
    ...loop,
    from: { value: 2, rate: 0, acceleration: 0 },
    to: { value: 2, rate: 0, acceleration: 0 },
  };
  const identity = AutoMovieEngineMotionProfile.transfer({
    start,
    joints: [loop],
  });
  if (!identity.success || identity.value.end !== start)
    throw new Error("The identical moving state must admit an immediate handoff.");

  const synchronized = AutoMovieEngineMotionProfile.transfer({
    start,
    duration: 2,
    joints: [loop, stationary],
  });
  if (!synchronized.success) throw new Error(synchronized.fix);
  if (!nclose(synchronized.value.end, 10, 1e-9) ||
      synchronized.value.arrivals.some((time) => !nclose(time, 10, 1e-9)))
    throw new Error("The requested time lies inside the six-second blocked interval.");

  const at = synchronized.value.at(0);
  state(at(7), 0, -1, 0);
  state(at(5), 5 / 6, 0.5, -1);
  state(at(9), -5 / 6, 0.5, 1);
  state(at(10), 0, 1, 0);
  state(synchronized.value.at(1)(8), 2, 0, 0);

  const independent = AutoMovieEngineMotionProfile.transfer({
    start,
    duration: 2,
    synchronize: "none",
    joints: [loop, stationary],
  });
  if (!independent.success ||
      !nclose(independent.value.arrivals[0], 10, 1e-9) ||
      !nclose(independent.value.arrivals[1], 6, 1e-9))
    throw new Error("An independent joint may arrive inside another joint's blocked interval.");

  const clipped = AutoMovieEngineMotionProfile.transfer({
    start,
    duration: 2,
    joints: [{ ...loop, minimum: -0.9, maximum: 0.9 }],
  });
  if (clipped.success || clipped.type !== "bounds" || !nclose(clipped.value, -23 / 24, 1e-9))
    throw new Error("A value limit must detect the interior extremum between knots.");
}
