import type { AutoMovieCoreGarmentFabric as Fabric } from "../../garment/AutoMovieCoreGarmentFabric";
import type { IGarmentContacts } from "../garment-barrier/IGarmentContacts";
import type { IGarmentPair } from "../garment-barrier/IGarmentPair";
import { prepareGarmentBarrier } from "../garment-barrier/prepareGarmentBarrier";
import type { IGarmentTerm } from "./IGarmentTerm";
import { prepareGarmentSystem } from "./prepareGarmentSystem";
import { stiffenGarmentBarrier } from "./stiffenGarmentBarrier";

/** Root mean square Newton speed in m/s that ends a step, the driver's `PNTol`. */
const TOLERANCE: number = 1e-3;

/**
 * Minimize the energy of one implicit Euler step after another.
 *
 * Codim-IPC 9c6cbe3a (Apache-2.0), `Library/FEM/Shell/IMPLICIT_EULER.h`,
 * `Advance_One_Step_IE_Discrete_Shell` and `Line_Search`. Each step minimizes
 * inertia, the squared interval times the elastic energy, and the barrier by
 * projected Newton: solve the tangent against the gradient, halve the step until
 * the sheet stays admissible, cut it at the first contact, then halve it until
 * the energy does not rise. A tangent that is not positive definite, or a search
 * that stalls, follows the gradient until a gradient step is no longer tiny.
 *
 * Differences from the source: the first barrier stiffness is IPC Toolkit's force
 * balance, each pair has its own offset, and the backtracking also ends when its
 * step underflows to zero.
 */
export function prepareGarmentDescent(props: {
  potential: Fabric.IPotential;
  contacts: IGarmentContacts;
  /** Kilograms per cloth particle. */
  masses: readonly number[];
  /** Cloth particles below this index stand still. */
  held: number;
  activation: number;
  offset: number;
  /** Seconds per step. */
  interval: number;
  /** Maximum Newton steps. */
  steps: number;
}): {
  /** Where inertia and weight alone would take each cloth particle, written by the caller. */
  free: Float64Array;
  /** Residual of the last linear solve relative to its right side, or null when its tangent was not positive definite. */
  linear: () => number | null;
  /**
   * The pairs in contact range now and the barrier's stiffness against the given
   * terms, for a lagged friction.
   */
  contact: (terms: readonly IGarmentTerm[]) => { pairs: readonly IGarmentPair[]; stiffness: number };
  /** Find the pairs again after the caller moved something. */
  refresh: () => void;
  /**
   * Descend from the current positions. `rest` ends the step at once when no free
   * particle's residual force accelerates it beyond the limit, and then the
   * result is null. Return false when the budget runs out or a face collapses.
   */
  descend: (step: {
    terms: readonly IGarmentTerm[];
    /** Leading particles that may move, the cloth alone by default. */
    active?: number;
    rest?: (acceleration: number) => boolean;
    /**
     * Ends a step that moves something to its place: true once it is there, null
     * after the terms changed. It replaces the tolerance.
     */
    gate?: (iteration: number, near: boolean) => boolean | null;
  }) => boolean | null;
} {
  const { potential, contacts, masses, held, activation, offset, interval, steps } = props;
  const count: number = masses.length;
  const square: number = interval * interval;
  const { positions } = contacts;
  const cloth: Float64Array = positions.subarray(0, 3 * count);
  const barrier = prepareGarmentBarrier(activation);
  const systems: Map<number, ReturnType<typeof prepareGarmentSystem>> = new Map();
  const free: Float64Array = new Float64Array(3 * count);
  const before: Float64Array = new Float64Array(positions.length);
  const elastic: Float64Array = new Float64Array(3 * count);
  const push: Float64Array = new Float64Array(positions.length);
  const gradient: Float64Array = new Float64Array(positions.length);
  const scaled: Float64Array = new Float64Array(9);
  let pairs: IGarmentPair[] = contacts.collect();
  let stiffness: { value: number; limit: number } | undefined;
  let linear: number | null = 0;

  /**
   * Write the gradient of every energy but the barrier's and the barrier's at unit
   * stiffness, which the first call weighs against each other. Return false once a
   * face collapses.
   */
  function slope(terms: readonly IGarmentTerm[], active: number): boolean {
    if (!potential.evaluate(cloth, elastic).success) return false;
    push.fill(0);
    barrier.differentiate(pairs, positions, (i, fx, fy, fz): void => {
      if (i < held || i >= active) return;
      push[3 * i]! += fx;
      push[3 * i + 1]! += fy;
      push[3 * i + 2]! += fz;
    });
    gradient.fill(0);
    for (let i: number = 3 * held; i < 3 * count; ++i)
      gradient[i] = square * elastic[i]! + masses[Math.floor(i / 3)]! * (cloth[i]! - free[i]!);
    for (const term of terms) term.force(gradient);
    gradient.fill(0, 0, 3 * held);
    stiffness ??= stiffenGarmentBarrier({ positions: cloth, masses, activation, offset,
      elastic: gradient.subarray(3 * held, 3 * count), contact: push.subarray(3 * held, 3 * count) });
    return true;
  }

  return {
    free,
    linear: (): number | null => linear,
    contact: (terms) => ({ pairs, stiffness: slope(terms, count) ? stiffness!.value : 0 }),
    refresh: (): void => {
      pairs = contacts.collect();
    },
    descend: ({ terms, active = count, rest, gate }): boolean | null => {
      const size: number = 3 * active;
      const direction: Float64Array = contacts.steps.subarray(0, size);
      let system = systems.get(active);
      if (!system) {
        system = prepareGarmentSystem(active, held);
        systems.set(active, system);
      }
      const { clear, add, solve } = system;

      /** Every energy but the barrier's, or null once a face collapses. */
      function store(): number | null {
        const response = potential.energy(cloth);
        if (!response.success) return null;
        let sum: number = square * (response.value.membrane + response.value.bending);
        for (let i: number = held; i < count; ++i)
          sum += masses[i]! / 2 * ((cloth[3 * i]! - free[3 * i]!) ** 2 +
            (cloth[3 * i + 1]! - free[3 * i + 1]!) ** 2 + (cloth[3 * i + 2]! - free[3 * i + 2]!) ** 2);
        for (const term of terms) sum += term.energy();
        return sum;
      }
      /** Total energy, or null outside the admitted domain. */
      function total(): number | null {
        const sum: number | null = store();
        const near: number | null = sum === null ? null : barrier.energy(pairs, positions);
        return sum === null || near === null ? null : sum + stiffness!.value * near;
      }
      /** Write the Newton step over the gradient, or return null without a positive definite tangent. */
      function newton(): number | null {
        clear();
        for (let i: number = held; i < count; ++i) {
          scaled.fill(0);
          for (const k of [0, 4, 8]) scaled[k] = masses[i]!;
          add(i, i, scaled);
        }
        for (const term of terms)
          term.stiffen((row, column, values): void => {
            if (row < active) add(row, column, values);
          });
        const taut: boolean = potential.tangent(cloth, (row, column, values): void => {
          for (let i: number = 0; i < 9; ++i) scaled[i] = square * values[i]!;
          add(row, column, scaled);
        });
        return taut && barrier.differentiate(pairs, positions, (): void => {}, (row, column, values): void => {
          if (row >= active) return;
          for (let i: number = 0; i < 9; ++i) scaled[i] = stiffness!.value * values[i]!;
          add(row, column, scaled);
        }) ? solve(direction) : null;
      }

      let energy: number = NaN;
      let descending: boolean = false;
      let last: { pairs: IGarmentPair[]; slacks: Float64Array } | undefined;
      const record: number[] = [];
      for (let iteration: number = 0; ; ++iteration) {
        if (iteration === steps || !slope(terms, active)) return false;
        if (iteration === 0) energy = total() ?? NaN;
        for (let i: number = 3 * held; i < size; ++i) gradient[i]! += stiffness!.value * push[i]!;
        if (iteration === 0 && rest) {
          let peak: number = 0;
          for (let i: number = held; i < count; ++i)
            peak = Math.max(peak, Math.hypot(
              gradient[3 * i]!, gradient[3 * i + 1]!, gradient[3 * i + 2]!) / (square * masses[i]!));
          if (rest(peak)) return null;
        }
        for (let i: number = 0; i < size; ++i) direction[i] = -gradient[i]!;
        if (!descending) {
          linear = newton();
          descending = linear === null;
        }

        before.set(positions);
        const move = (part: number): void => {
          for (let i: number = 3 * held; i < size; ++i) positions[i] = before[i]! + part * direction[i]!;
        };
        let alpha: number = 1;
        for (move(alpha); store() === null && alpha > 0; move(alpha)) alpha /= 2;
        positions.set(before);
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
          const slacks: Float64Array = barrier.slacks(last.pairs, positions);
          const closes: boolean = last.slacks.some((slack, i) => slack < 1e-18 && slacks[i]! < slack);
          if (closes && stiffness!.value < stiffness!.limit) {
            stiffness!.value *= 2;
            energy = total()!;
          }
        }
        last = { pairs, slacks: barrier.slacks(pairs, positions) };

        let sum: number = 0;
        for (let i: number = 3 * held; i < size; ++i) sum += direction[i]! ** 2;
        const speed: number = Math.sqrt(sum / (count - held)) / interval;
        record.push(speed);
        if (record.length > 3) record.shift();
        // Three Newton steps in a row must meet the tolerance. A gradient step never does.
        const done: boolean = !descending && record.length === 3 && Math.max(...record) <= TOLERANCE;
        if (alpha < 1e-8 && feasible > 1e-8) {
          // A tiny step is expected once the Newton step itself is.
          if (!descending && speed < TOLERANCE) record.splice(0, 3, speed, speed, speed);
          else descending = true;
        } else descending = false;
        if (!gate) {
          if (done) return true;
          continue;
        }
        const reached: boolean | null = gate(iteration, Math.max(...record) < 10 * TOLERANCE);
        if (reached) return true;
        if (reached === null) energy = total()!;
      }
    },
  };
}
