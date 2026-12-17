import type { AutoMovieCoreGarmentFabric as Fabric } from "../../garment/AutoMovieCoreGarmentFabric";
import type { IGarmentContacts } from "../garment-barrier/IGarmentContacts";
import type { IGarmentPair } from "../garment-barrier/IGarmentPair";
import { prepareGarmentBarrier } from "../garment-barrier/prepareGarmentBarrier";
import { prepareGarmentSystem } from "./prepareGarmentSystem";
import { stiffenGarmentBarrier } from "./stiffenGarmentBarrier";

/** Seconds per step, the `dt` of Codim-IPC's garment project. */
const INTERVAL: number = 0.04;
/** Root mean square Newton speed in m/s that ends a step, the driver's `PNTol`. */
const TOLERANCE: number = 1e-3;

/**
 * Let a held cloth come to rest under its weight, fabric and contacts by
 * implicit Euler steps that each start without velocity.
 *
 * Codim-IPC 9c6cbe3a (Apache-2.0), `Library/FEM/Shell/IMPLICIT_EULER.h`,
 * `Advance_One_Step_IE_Discrete_Shell` and `Line_Search`, driven as
 * `Python/Drivers/FEMDiscreteShellBase.py`, `advance_one_time_step`, does
 * with `zeroVel`. Each step minimizes inertia, the squared interval times
 * the elastic energy, and the barrier by projected Newton: solve the
 * tangent against the gradient, halve the step until the sheet stays
 * admissible, cut it at the first contact, then halve it until the energy
 * does not rise. A tangent that is not positive definite, or a search that
 * stalls, follows the gradient until a gradient step is no longer tiny.
 *
 * Differences from the source: the first barrier stiffness is IPC
 * Toolkit's force balance, each pair has its own offset, the backtracking
 * also ends when its step underflows to zero, and there is no friction.
 * The cloth is at rest once no free particle's static residual force
 * accelerates its mass beyond `acceleration`.
 *
 * Positions start in `contacts.positions` and end there.
 */
export function minimizeGarment(props: {
  potential: Fabric.IPotential;
  contacts: IGarmentContacts;
  masses: readonly number[];
  held: number;
  weight: number;
  activation: number;
  offset: number;
  acceleration: number;
  /** Maximum Euler steps, and Newton steps in each. */
  steps: number;
}): {
  steps: number;
  acceleration: number;
  /** Residual of the last linear solve relative to its right side, or null when its tangent was not positive definite. */
  linear: number | null;
  settled: boolean;
} {
  const { potential, contacts, masses, held, weight, activation, offset, steps } = props;
  const count: number = masses.length;
  const size: number = 3 * count;
  const square: number = INTERVAL * INTERVAL;
  const x: Float64Array = contacts.positions.subarray(0, size);
  const direction: Float64Array = contacts.steps.subarray(0, size);
  const barrier = prepareGarmentBarrier(activation);
  const system = prepareGarmentSystem(count, held);
  /** Where inertia and weight alone would take each particle. */
  const free: Float64Array = new Float64Array(size);
  const before: Float64Array = new Float64Array(size);
  const elastic: Float64Array = new Float64Array(size);
  const contact: Float64Array = new Float64Array(size);
  const gradient: Float64Array = new Float64Array(size);
  const scaled: Float64Array = new Float64Array(9);
  let pairs: IGarmentPair[] = contacts.collect();
  let stiffness: { value: number; limit: number } | undefined;
  let peak: number = Infinity;
  let linear: number | null = 0;

  /** Inertial and elastic energy at the current pose, or null once a face collapses. */
  function store(): number | null {
    const response = potential.energy(x);
    if (!response.success) return null;
    let sum: number = square * (response.value.membrane + response.value.bending);
    for (let i: number = held; i < count; ++i)
      sum += masses[i]! / 2 * ((x[3 * i]! - free[3 * i]!) ** 2 +
        (x[3 * i + 1]! - free[3 * i + 1]!) ** 2 + (x[3 * i + 2]! - free[3 * i + 2]!) ** 2);
    return sum;
  }
  /** Total energy at the current pose, or null outside the admitted domain. */
  function total(): number | null {
    const sum: number | null = store();
    const push: number | null = sum === null ? null : barrier.energy(pairs, contacts.positions);
    return sum === null || push === null ? null : sum + stiffness!.value * push;
  }
  /** Add the interval's share of the elastic tangent. */
  function pull(row: number, column: number, values: Float64Array): void {
    for (let i: number = 0; i < 9; ++i) scaled[i] = square * values[i]!;
    system.add(row, column, scaled);
  }
  /** Add the stiffened barrier's block to the tangent. */
  function press(row: number, column: number, values: Float64Array): void {
    if (row >= count) return;
    for (let i: number = 0; i < 9; ++i) scaled[i] = stiffness!.value * values[i]!;
    system.add(row, column, scaled);
  }
  function solve(): number | null {
    system.clear();
    const inertia: Float64Array = new Float64Array(9);
    for (let i: number = held; i < count; ++i) {
      inertia[0] = inertia[4] = inertia[8] = masses[i]!;
      system.add(i, i, inertia);
    }
    return potential.tangent(x, pull) &&
      barrier.differentiate(pairs, contacts.positions, (): void => {}, press)
      ? system.solve(direction) : null;
  }

  for (let step: number = 0; step < steps; ++step) {
    free.set(x);
    for (let i: number = held; i < count; ++i) free[3 * i + 1]! -= square * weight;
    let energy: number = stiffness ? total() ?? NaN : NaN;
    let descend: boolean = false;
    let last: { pairs: IGarmentPair[]; slacks: Float64Array } | undefined;
    const record: number[] = [];
    let iteration: number = 0;
    for (;; ++iteration) {
      if (iteration === steps || !potential.evaluate(x, elastic).success)
        return { steps: step, acceleration: peak, linear, settled: false };
      contact.fill(0);
      barrier.differentiate(pairs, contacts.positions, (i, fx, fy, fz): void => {
        if (i < held || i >= count) return;
        contact[3 * i]! += fx;
        contact[3 * i + 1]! += fy;
        contact[3 * i + 2]! += fz;
      });
      for (let i: number = 0; i < size; ++i)
        gradient[i] = i < 3 * held ? 0
          : square * elastic[i]! + masses[Math.floor(i / 3)]! * (x[i]! - free[i]!);
      if (!stiffness) {
        stiffness = stiffenGarmentBarrier({ positions: x, masses, activation, offset,
          elastic: gradient.subarray(3 * held), contact: contact.subarray(3 * held) });
        energy = total() ?? NaN;
      }
      for (let i: number = 3 * held; i < size; ++i) gradient[i]! += stiffness.value * contact[i]!;
      if (iteration === 0) {
        // At the start inertia carries only the weight, so this is the static residual.
        peak = 0;
        for (let i: number = held; i < count; ++i)
          peak = Math.max(peak, Math.hypot(
            gradient[3 * i]!, gradient[3 * i + 1]!, gradient[3 * i + 2]!) / (square * masses[i]!));
        if (peak <= props.acceleration)
          return { steps: step, acceleration: peak, linear, settled: true };
      }
      for (let i: number = 0; i < size; ++i) direction[i] = -gradient[i]!;
      if (!descend) {
        linear = solve();
        descend = linear === null;
      }

      before.set(x);
      const move = (part: number): void => {
        for (let i: number = 3 * held; i < size; ++i)
          x[i] = before[i]! + part * direction[i]!;
      };
      let alpha: number = 1;
      for (move(alpha); store() === null && alpha > 0; move(alpha)) alpha /= 2;
      x.set(before);
      alpha = contacts.advance(alpha);
      const feasible: number = alpha;
      let next: number | null;
      for (;;) {
        move(alpha);
        pairs = contacts.collect();
        next = total();
        if ((next !== null && next <= energy) || !(alpha > 0)) break;
        alpha /= 2;
      }
      energy = next!;
      if (last) {
        // Stiffen the barrier while a nearly touching pair still closes.
        const slacks: Float64Array = barrier.slacks(last.pairs, contacts.positions);
        const closes: boolean = last.slacks.some((slack, i) => slack < 1e-18 && slacks[i]! < slack);
        if (closes && stiffness.value < stiffness.limit) {
          stiffness.value *= 2;
          energy = total()!;
        }
      }
      last = { pairs, slacks: barrier.slacks(pairs, contacts.positions) };

      let sum: number = 0;
      for (let i: number = 3 * held; i < size; ++i) sum += direction[i]! ** 2;
      const speed: number = Math.sqrt(sum / (count - held)) / INTERVAL;
      record.push(speed);
      if (record.length > 3) record.shift();
      // Three Newton steps in a row must meet the tolerance. A gradient step never does.
      const done: boolean = !descend && record.length === 3 && Math.max(...record) <= TOLERANCE;
      if (alpha < 1e-8 && feasible > 1e-8) {
        // A tiny step is expected once the Newton step itself is.
        if (!descend && speed < TOLERANCE) record.splice(0, 3, speed, speed, speed);
        else descend = true;
      } else descend = false;
      if (done) break;
    }
  }
  return { steps, acceleration: peak, linear, settled: false };
}
