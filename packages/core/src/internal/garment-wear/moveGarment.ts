import type {
  IAutoMovieArchetypeError,
  IAutoMovieGarmentCut,
  IAutoMovieGarmentFit,
  IAutoMovieGarmentStep,
  IAutoMovieGarmentSupport,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareGarmentContacts } from "../garment-barrier/prepareGarmentContacts";
import { prepareGarmentFriction } from "../garment-barrier/prepareGarmentFriction";
import { adoptGarmentErrors } from "../garment-cut/adoptGarmentErrors";
import { createGarmentError } from "../garment-cut/createGarmentError";
import { prepareGarmentFabric } from "../garment-fabric/prepareGarmentFabric";
import type { IGarmentTerm } from "../garment-newton/IGarmentTerm";
import { approachGarmentTarget } from "../garment-newton/approachGarmentTarget";
import { drawGarmentParticles } from "../garment-newton/drawGarmentParticles";
import { holdGarmentLevels } from "../garment-newton/holdGarmentLevels";
import { prepareGarmentDescent } from "../garment-newton/prepareGarmentDescent";
import { GARMENT_ACTIVATION } from "./GARMENT_ACTIVATION";
import { levelGarment } from "./levelGarment";
import { measureGarmentEdges } from "./measureGarmentEdges";
import { measureGarmentExtension } from "./measureGarmentExtension";
import { prepareGarmentClearance } from "./prepareGarmentClearance";

/** Maximum Newton steps of one descent, and drives of the body, as for a garment put on. */
const STEPS: number = 1000;

/** Speed in m/s below which friction holds, the driver's `epsv`. */
const SLIP: number = 1e-3;

/**
 * Carry a worn garment through one movement of the body.
 *
 * Codim-IPC 9c6cbe3a (Apache-2.0), `Projects/FEMShell/5_garments.py`, loads a
 * draped garment and moves the mannequin in it frame by frame. Its
 * `Library/FEM/Shell/IMPLICIT_EULER.h`, `Advance_One_Step_IE_Discrete_Shell`,
 * takes the body to its new place at once where no cloth lies in the way.
 * Otherwise the body pushes: a growing penalty draws it there while the cloth
 * gives way. The cloth then comes to the least energy of an implicit Euler step
 * with inertia, weight, elasticity, contact and friction. Grips on the cloth are
 * the same constraint as the body, so they move with it and hold alike.
 *
 * The source stops a pushing body at 99 % of its way and leaves the rest to the
 * next frame. Ours repeats both drives until the body stands where it was told
 * to, since the caller draws it there.
 */
export function moveGarment(
  cut: IAutoMovieGarmentCut,
  support: IAutoMovieGarmentSupport,
  fit: IAutoMovieGarmentFit,
  step: IAutoMovieGarmentStep,
): IAutoMovieResult<IAutoMovieGarmentFit, IAutoMovieArchetypeError, null> {
  const { topology, pattern } = cut;
  const { wearer, fabric, clearance, stretch } = support;
  const { duration, at, friction, grips = [] } = step;
  const errors: IAutoMovieArchetypeError[] = [];
  const reject = (axis: string, value: unknown, reason: string): void => {
    errors.push(createGarmentError(cut, axis, value, reason));
  };
  const size: number = 3 * (topology?.masses.length ?? 0);
  if (!topology) reject("density", cut.density, "the pieces are cut and never sewn");
  else {
    if (fabric.density !== cut.density)
      reject("fabric.density", fabric.density, `the garment was cut from ${cut.density} kg/m²`);
    if (fit.positions.length !== size || !fit.positions.every(Number.isFinite))
      reject("positions", fit.positions.length, `a fit states ${size} finite coordinates`);
    if (fit.velocity && (fit.velocity.length !== size || !fit.velocity.every(Number.isFinite)))
      reject("velocity", fit.velocity.length, `a fit states ${size} finite speeds`);
  }
  if (fabric.damping !== 0)
    reject("fabric.damping", fabric.damping, "the step has no damping of the cloth's own");
  if (!(clearance >= fabric.thickness / 2 && clearance < Infinity))
    reject("clearance", clearance, "the cloth's middle lies half its thickness off the skin");
  if (!(stretch >= 0 && stretch < Infinity))
    reject("stretch", stretch, "a stretch limit is not negative");
  if (!(duration > 0 && duration < Infinity && duration * duration > 0))
    reject("duration", duration, "a movement takes time");
  if (!(friction >= 0 && friction < Infinity))
    reject("friction", friction, "a friction coefficient is not negative");
  if (![at.x, at.y, at.z].every(Number.isFinite)) reject("at", at, "a place is finite");
  if (step.positions.length !== wearer.positions.length ||
      !Array.prototype.every.call(step.positions, Number.isFinite))
    reject("positions", step.positions.length, "the body keeps its vertices as it moves");
  const held: Set<number> = new Set();
  for (const [i, { particle, position }] of grips.entries()) {
    if (held.has(particle) || !(particle in (topology?.masses ?? [])))
      reject(`grips[${i}].particle`, particle, "a grip names its own particle of the cut");
    if (![position.x, position.y, position.z].every(Number.isFinite))
      reject(`grips[${i}].position`, position, "a place is finite");
    held.add(particle);
  }
  if (!topology || errors.length) return { success: false, value: null, errors };

  const prepared = prepareGarmentFabric(topology, pattern, fabric);
  if (!prepared.success) return refuse(prepared.errors);
  const { masses, particles } = topology;
  const count: number = masses.length;
  const indices: number[] = topology.indices.map((i) => particles[i]!);
  const before = prepareGarmentClearance({ support, under: [], indices, count });
  const after = prepareGarmentClearance({
    support: { ...support, wearer: { ...wearer, positions: step.positions } }, under: [], indices, count,
  });
  if (!before.success) return refuse(before.errors);
  if (!after.success) return refuse(after.errors);
  const touching = before.value(fit.positions);
  if (touching) return refuse(touching);

  const contacts = prepareGarmentContacts({
    count,
    held,
    indices,
    obstacles: [{ positions: wearer.positions, indices: wearer.indices, clearance }],
    rest: measureGarmentEdges(topology),
    thickness: fabric.thickness,
    activation: GARMENT_ACTIVATION,
    moving: true,
  });
  const { positions, steps } = contacts;
  positions.set(fit.positions);
  const start: Float64Array = positions.slice();
  const square: number = duration * duration;
  const potential = prepared.value.potential();
  // The body's skin and the grips are told where to go, the source's `DBC`.
  const driven: Int32Array = Int32Array.from([
    ...held,
    ...Array.from({ length: wearer.positions.length / 3 }, (_, i) => count + i),
  ]);
  const targets: Float64Array = Float64Array.from([
    ...grips.flatMap(({ position }) => [position.x, position.y, position.z]),
    ...Array.from(step.positions),
  ]);
  const { free, contact, refresh, descend } = prepareGarmentDescent({
    potential,
    contacts,
    masses,
    held,
    activation: GARMENT_ACTIVATION,
    offset: Math.max(clearance, fabric.thickness),
    interval: duration,
    steps: STEPS,
  });
  for (let i: number = 0; i < size; ++i)
    free[i] = fit.positions[i]! + duration * (fit.velocity?.[i] ?? 0) - (i % 3 === 1 ? square * 9.80665 : 0);

  let arrived: boolean = arrive();
  const levels: IGarmentTerm = holdGarmentLevels(positions, levelGarment(cut, topology, at.y), square);
  const terms: readonly IGarmentTerm[] = [
    levels,
    prepareGarmentFriction({
      positions, start, ...contact([levels]), activation: GARMENT_ACTIVATION,
      coefficient: friction, slip: duration * SLIP,
    }),
  ];
  if (!arrived) {
    // What is already in its place stands still, the source's `DBCb_fixed`.
    const still: Uint8Array = new Uint8Array(positions.length / 3);
    for (const [i, row] of driven.entries())
      if ([0, 1, 2].every((k) => positions[3 * row + k] === targets[3 * i + k])) still[row] = 1;
    // The source gives the body the cloth's density.
    const weights: Float64Array = new Float64Array(positions.length / 3);
    weights.set(masses);
    for (let i: number = 0; i < wearer.indices.length; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => {
        const row: number = 3 * wearer.indices[i + k]!;
        return [wearer.positions[row]!, wearer.positions[row + 1]!, wearer.positions[row + 2]!];
      }) as [number[], number[], number[]];
      const [u, v] = [b, c].map((end) => end.map((value, k) => value - a[k]!)) as [number[], number[]];
      const area: number = Math.hypot(
        u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!) / 2;
      for (let k: number = 0; k < 3; ++k)
        weights[count + wearer.indices[i + k]!]! += fabric.density * area / 3;
    }
    for (let drive: number = 0; !arrived && drive < STEPS; ++drive) {
      const approach = approachGarmentTarget(gap);
      const pushed: boolean | null = descend({
        terms: [...terms, drawGarmentParticles(positions, driven, targets,
          (i): number => approach.penalty() * weights[driven[i]!]!)],
        still,
        gate: approach.gate,
      });
      arrived = arrive();
      if (!pushed || (!arrived && approach.stalled())) break;
    }
    if (!arrived) {
      reject("positions", step.duration, "the cloth does not let the body or a grip reach its place");
      return { success: false, value: null, errors };
    }
  }
  if (!descend({ terms })) {
    reject("duration", duration, `the step does not converge within ${STEPS} Newton steps`);
    return { success: false, value: null, errors };
  }
  const pose: Float64Array = positions.slice(0, size);
  const touches = after.value(pose);
  if (touches) return refuse(touches);
  const { extension, place, yarns } = measureGarmentExtension(topology, pattern, pose);
  if (!(extension <= stretch)) {
    reject("stretch", stretch, `${place} must stretch by ${extension}${yarns} to follow`);
    return { success: false, value: null, errors };
  }
  return {
    success: true,
    value: { positions: pose, extension, velocity: pose.map((value, i) => (value - start[i]!) / duration) },
  };

  /** Root of the summed squared distances of the body and the grips from their places. */
  function gap(): number {
    let sum: number = 0;
    for (const [i, target] of targets.entries())
      sum += (positions[3 * driven[Math.floor(i / 3)]! + i % 3]! - target) ** 2;
    return Math.sqrt(sum);
  }
  /**
   * Take the body and the grips to their places at once, unless the cloth lies in
   * their way or a face would collapse.
   */
  function arrive(): boolean {
    const from: Float64Array = positions.slice();
    const place = (write: (slot: number, target: number) => void): void => {
      for (const [i, target] of targets.entries())
        write(3 * driven[Math.floor(i / 3)]! + i % 3, target);
    };
    steps.fill(0);
    place((slot, target): void => {
      steps[slot] = target - from[slot]!;
    });
    let clear: boolean = contacts.advance(1) === 1;
    if (clear) {
      place((slot, target): void => {
        positions[slot] = target;
      });
      clear = potential.energy(positions.subarray(0, size)).success;
      if (!clear) positions.set(from);
    }
    refresh();
    return clear;
  }
  function refuse(
    sources: readonly IAutoMovieGeometryError[],
  ): IAutoMovieResult.IFailure<null, IAutoMovieArchetypeError> {
    return { success: false, value: null, errors: adoptGarmentErrors(cut.name, sources) };
  }
}
