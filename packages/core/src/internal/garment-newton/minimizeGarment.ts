import type { AutoMovieCoreGarmentFabric as Fabric } from "../../garment/AutoMovieCoreGarmentFabric";
import type { IGarmentContacts } from "../garment-barrier/IGarmentContacts";
import type { IGarmentPair } from "../garment-barrier/IGarmentPair";
import { prepareGarmentBarrier } from "../garment-barrier/prepareGarmentBarrier";
import type { IGarmentLevel } from "./IGarmentLevel";
import { prepareGarmentSystem } from "./prepareGarmentSystem";
import { stiffenGarmentBarrier } from "./stiffenGarmentBarrier";

/** Seconds per step, the `dt` of Codim-IPC's garment project. */
const INTERVAL: number = 0.04;
/** Root mean square Newton speed in m/s that ends a step, the driver's `PNTol`. */
const TOLERANCE: number = 1e-3;

/** The `k_stitch` of Codim-IPC's garment project in N/m. */
const STITCH: number = 1000;

/** First penalty that draws nodes to a constraint, in multiples of their inertia, `DBCStiff`. */
const JOIN: number = 1e6;
/** The penalty doubles while it lies below this. */
const JOIN_LIMIT: number = 1e8;
/** Share of the way to a constraint at which it counts as met, `progress`. */
const JOINED: number = 0.99;
/** Change of that share over a Newton step below which the way is blocked, `stopMDBC`. */
const STALLED: number = 0.001;

/** GarmentCode's `attachment_stiffness` in N/m. */
const ATTACHMENT: number = 1000;
/** Steps in the ten weightless frames at 60 per second, its `zero_gravity_steps`. */
const WEIGHTLESS: number = Math.ceil(10 / 60 / INTERVAL);
/** Travel in metres between frames, summed over the axes, its `static_threshold`. */
const STATIC: number = 3e-4;
/** Share of the particles that may travel further, its `non_static_percent`. */
const RESTLESS: number = 0.015;

/**
 * Let a cloth come to rest under its weight, fabric, supports and contacts by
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
 * With `levels`, follow GarmentCode d449629979 (MIT),
 * `pygarment/meshgen/garment.py`, and `assets/Sim_props/default_sim_props.yaml`:
 * springs draw particles to horizontal planes (`_add_attachment_labels`), the
 * weight starts after the first steps (`update`), and the cloth is also at rest
 * once few particles still travel in a step (`is_static`).
 *
 * With `stitches`, draw the copies of each sewn vertex together, as
 * `Library/FEM/Shell/STITCH.h`, `Compute_Stitch_Energy`, its gradient and its
 * Hessian do. The source ties a vertex to a point of an edge, ours to the vertex
 * at the same station of the other cut line. The source leaves its seams on these
 * springs. Ours become one vertex, so the copies then move to `close` as
 * `IMPLICIT_EULER.h` moves nodes to a constraint. Each step first tries the whole
 * way at once. If a contact lies in it, the step draws them together by a
 * penalty per mass, doubled whenever it comes near its tolerance while less than
 * 99 % of the way is done, until three Newton steps past the thirtieth close no
 * more. Two copies at their common centre of mass leave half
 * their reduced mass times the squared gap.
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
  /** Planes of a garment just sewn, or none for a cloth at its place. */
  levels?: readonly IGarmentLevel[];
  /** Pairs of particles that open seams draw together, none of them held. */
  stitches?: readonly (readonly [number, number])[];
  /** Where the particles of a pose stand once the stitches have joined them. */
  close?: (positions: Float64Array) => Float64Array;
}): {
  steps: number;
  acceleration: number;
  /** Residual of the last linear solve relative to its right side, or null when its tangent was not positive definite. */
  linear: number | null;
  settled: boolean;
  /** Whether no seam is open. Contact can keep stitched copies from meeting. */
  closed: boolean;
} {
  const { potential, contacts, masses, held, weight, activation, offset, steps, levels, stitches = [] } = props;
  const count: number = masses.length;
  const size: number = 3 * count;
  const square: number = INTERVAL * INTERVAL;
  const x: Float64Array = contacts.positions.subarray(0, size);
  const direction: Float64Array = contacts.steps.subarray(0, size);
  const barrier = prepareGarmentBarrier(activation);
  const system = prepareGarmentSystem(count, held);
  /** Where inertia and weight alone would take each particle. */
  const free: Float64Array = new Float64Array(size);
  const begin: Float64Array = new Float64Array(size);
  const before: Float64Array = new Float64Array(size);
  const elastic: Float64Array = new Float64Array(size);
  const contact: Float64Array = new Float64Array(size);
  const gradient: Float64Array = new Float64Array(size);
  const scaled: Float64Array = new Float64Array(9);
  let pairs: IGarmentPair[] = contacts.collect();
  let stiffness: { value: number; limit: number } | undefined;
  let peak: number = Infinity;
  let linear: number | null = 0;
  const ties: readonly number[] = stitches.map(([a, b]) =>
    masses[a]! * masses[b]! / (masses[a]! + masses[b]!));
  /** The penalty of a step that joins the copies, and their gap at its start. */
  let join: { penalty: number; gap: number } | undefined;
  /** Join the copies at once, unless a contact lies in their way. */
  function meet(): boolean {
    const target: Float64Array = props.close!(x);
    for (let i: number = 0; i < size; ++i) direction[i] = target[i]! - x[i]!;
    if (contacts.advance(1) < 1) return false;
    x.set(target);
    return true;
  }

  /** Stiffness of one stitch in this step's energy. */
  function tie(at: number): number {
    return join ? join.penalty * ties[at]! : square * STITCH;
  }
  /** Root of the summed squared gaps of the stitches. */
  function gap(): number {
    let sum: number = 0;
    for (const [a, b] of stitches)
      for (let k: number = 0; k < 3; ++k) sum += (x[3 * a + k]! - x[3 * b + k]!) ** 2;
    return Math.sqrt(sum);
  }

  /** Inertial and elastic energy at the current pose, or null once a face collapses. */
  function store(): number | null {
    const response = potential.energy(x);
    if (!response.success) return null;
    let sum: number = square * (response.value.membrane + response.value.bending);
    for (let i: number = held; i < count; ++i)
      sum += masses[i]! / 2 * ((x[3 * i]! - free[3 * i]!) ** 2 +
        (x[3 * i + 1]! - free[3 * i + 1]!) ** 2 + (x[3 * i + 2]! - free[3 * i + 2]!) ** 2);
    for (const { particle, height } of levels ?? [])
      sum += square * ATTACHMENT / 2 * (x[3 * particle + 1]! - height) ** 2;
    for (const [i, [a, b]] of stitches.entries())
      for (let k: number = 0; k < 3; ++k)
        sum += tie(i) / 2 * (x[3 * a + k]! - x[3 * b + k]!) ** 2;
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
    /** Add the same value along each axis. */
    function brace(row: number, column: number, value: number): void {
      scaled.fill(0);
      for (const k of [0, 4, 8]) scaled[k] = value;
      system.add(row, column, scaled);
    }
    for (let i: number = held; i < count; ++i) brace(i, i, masses[i]!);
    scaled.fill(0);
    scaled[4] = square * ATTACHMENT;
    for (const { particle } of levels ?? []) system.add(particle, particle, scaled);
    for (const [i, [a, b]] of stitches.entries()) {
      brace(a, a, tie(i));
      brace(b, b, tie(i));
      brace(Math.max(a, b), Math.min(a, b), -tie(i));
    }
    return potential.tangent(x, pull) &&
      barrier.differentiate(pairs, contacts.positions, (): void => {}, press)
      ? system.solve(direction) : null;
  }

  for (let step: number = 0; step < steps; ++step) {
    const weightless: boolean = levels !== undefined && step < WEIGHTLESS;
    begin.set(x);
    free.set(x);
    if (!weightless)
      for (let i: number = held; i < count; ++i) free[3 * i + 1]! -= square * weight;
    let energy: number = stiffness ? total() ?? NaN : NaN;
    let descend: boolean = false;
    let last: { pairs: IGarmentPair[]; slacks: Float64Array } | undefined;
    const record: number[] = [];
    /** Shares of the way that the last Newton steps closed. */
    const progress: number[] = [];
    let stalled: boolean = false;
    let iteration: number = 0;
    for (;; ++iteration) {
      if (iteration === steps || !potential.evaluate(x, elastic).success)
        return { steps: step, acceleration: peak, linear, settled: false, closed: false };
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
      for (const { particle, height } of levels ?? [])
        gradient[3 * particle + 1]! += square * ATTACHMENT * (x[3 * particle + 1]! - height);
      for (const [i, [a, b]] of stitches.entries())
        for (let k: number = 0; k < 3; ++k) {
          const slope: number = tie(i) * (x[3 * a + k]! - x[3 * b + k]!);
          gradient[3 * a + k]! += slope;
          gradient[3 * b + k]! -= slope;
        }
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
        // Open seams still have to meet, however still the cloth lies.
        if (!stitches.length && !weightless && peak <= props.acceleration)
          return { steps: step, acceleration: peak, linear, settled: true, closed: true };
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
      if (join) {
        const part: number = 1 - gap() / join.gap;
        if (part >= JOINED) break;
        progress.push(part);
        if (progress.length > 4) progress.shift();
        stalled = iteration >= 30 && progress.every((one, i) =>
          i === 0 || Math.abs(one - progress[i - 1]!) < STALLED);
        if (stalled) break;
        if (Math.max(...record) < 10 * TOLERANCE && join.penalty < JOIN_LIMIT) {
          join.penalty *= 2;
          energy = total()!;
        }
        continue;
      }
      if (done) break;
    }
    if (!levels || weightless) continue;
    if (join) {
      const closed: boolean = meet();
      if (closed || stalled)
        return { steps: step + 1, acceleration: peak, linear, settled: true, closed };
      join = { penalty: JOIN, gap: gap() };
      continue;
    }
    let moving: number = 0;
    for (let i: number = 0; i < size; i += 3)
      if (Math.abs(x[i]! - begin[i]!) + Math.abs(x[i + 1]! - begin[i + 1]!) +
          Math.abs(x[i + 2]! - begin[i + 2]!) > STATIC) ++moving;
    if (moving > RESTLESS * count) continue;
    if (!stitches.length || meet())
      return { steps: step + 1, acceleration: peak, linear, settled: true, closed: true };
    join = { penalty: JOIN, gap: gap() };
  }
  return { steps, acceleration: peak, linear, settled: false, closed: false };
}
