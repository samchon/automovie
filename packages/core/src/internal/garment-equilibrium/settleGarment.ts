import type { IAutoMovieGarmentTopology } from "@automovie/interface";

import { AutoMovieCoreGarmentContact as Contact } from "../../garment/AutoMovieCoreGarmentContact";
import type { AutoMovieCoreGarmentEquilibrium as Equilibrium } from "../../garment/AutoMovieCoreGarmentEquilibrium";
import { AutoMovieCoreGarmentFabric as Fabric } from "../../garment/AutoMovieCoreGarmentFabric";
import { AutoMovieCoreSoftMaxSteps } from "../../soft/AutoMovieCoreSoftMaxSteps";
import { prepareGarmentContacts } from "../garment-barrier/prepareGarmentContacts";
import { minimizeGarment } from "../garment-newton/minimizeGarment";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { visitGarmentStrain } from "./visitGarmentStrain";

/**
 * Distance in metres beyond an offset over which contact acts, the `dHat`
 * of Codim-IPC 9c6cbe3a's garment projects.
 */
const ACTIVATION: number = 1e-3;

/** Keep draw order and chart seams intact. Only the solver's physical degrees of freedom are permuted. */
export function settleGarment(
  input: Equilibrium.IRequest,
): Equilibrium.Result<Equilibrium.IFit> {
  const { pattern, fabric, positions, pins, wearer, length, clearance,
    speed, steps, stretch } = input;
  const source = input.topology;
  const count: number = source.masses.length;
  const fixed: Set<number> = new Set(pins);
  if (positions.length !== 3 * count || !fixed.size || fixed.size >= count || fixed.size !== pins.length ||
      pins.some((v) => !(Number.isInteger(v) && v >= 0 && v < count)) ||
      source.masses.some((m) => !(m > 0 && Number.isFinite(m))))
    return refuseGeometry("mesh", "Supply physical positions, positive masses and distinct fixed particles.", { path: "pins" });
  if (!(length > 0 && clearance >= fabric.thickness / 2 && speed > 0 && stretch >= 0 &&
      [length, clearance, speed, stretch].every(Number.isFinite) &&
      Number.isSafeInteger(steps) && steps > 0 && steps <= AutoMovieCoreSoftMaxSteps))
    return refuseGeometry("measurement", "Supply a valid support, material limits and solve budget.", { path: "settings" });
  const order: number[] = [...pins];
  for (let i: number = 0; i < count; ++i) if (!fixed.has(i)) order.push(i);
  const local: Uint32Array = new Uint32Array(count);
  for (const [i, v] of order.entries()) local[v] = i;
  const topology: IAutoMovieGarmentTopology = {
    ...source,
    masses: order.map((v) => source.masses[v]!),
    particles: source.particles.map((v) => local[v]!),
    rims: source.rims.map((rim) => ({
      ...rim,
      particles: rim.particles.map((v) => local[v]!),
    })),
  };
  const prepared = Fabric.prepare(topology, pattern, fabric);
  if (!prepared.success) return prepared;
  // A face without any bending operator would fold at no cost. A face
  // with the averaged operator still bends.
  const { unresolvedFaces } = prepared.value;
  if (fabric.bending && unresolvedFaces.length)
    return refuseGeometry("measurement", "Require a bending operator on each sewn face.", {
      path: "curvature", value: { unresolvedFaces },
    });
  const indices: number[] = topology.indices.map((j) => topology.particles[j]!);
  const skin = Contact.prepareStationary(wearer.positions, wearer.indices, count);
  if (!skin.success) return skin;
  const start: Float64Array = new Float64Array(3 * count);
  for (let j: number = 0; j < start.length; ++j)
    start[j] = positions[3 * order[Math.floor(j / 3)]! + j % 3]!;
  function clear(pose: Float64Array) {
    if (!skin.success) return skin;
    return skin.value.check({
      cloth: { start: pose, end: pose, indices, deviation: 0 },
      selfClearance: fabric.thickness,
      clearance,
      activation: 0,
      timeTolerance: 1,
      budget: 1,
    });
  }
  const initial = clear(start);
  if (!initial.success) return { ...initial, value: null };
  const lengths: Map<number, number> = new Map();
  for (let i: number = 0; i < indices.length; ++i) {
    const j: number = i % 3 === 2 ? i - 2 : i + 1;
    const a = topology.flat[topology.indices[i]!]!;
    const b = topology.flat[topology.indices[j]!]!;
    const rest: number = Math.hypot(a.x - b.x, a.y - b.y);
    lengths.set(indices[i]! * count + indices[j]!, rest);
    lengths.set(indices[j]! * count + indices[i]!, rest);
  }
  const contacts = prepareGarmentContacts({
    count, held: pins.length, indices, skin: wearer, clearance,
    rest: (a, b): number => lengths.get(a * count + b)!,
    thickness: fabric.thickness, activation: ACTIVATION,
  });
  contacts.positions.set(start);
  const period: number = Math.sqrt(length / 9.80665);
  const result = minimizeGarment({
    potential: prepared.value.potential(), contacts, masses: topology.masses,
    held: pins.length, weight: 9.80665, activation: ACTIVATION,
    offset: Math.max(clearance, fabric.thickness), acceleration: speed / period, steps,
  });
  if (!result.settled)
    return refuseGeometry("measurement", "No equilibrium on the actual skin within budget.",
      { path: "steps", value: {
        steps: result.steps, drift: result.acceleration * period, linear: result.linear,
      } });
  const pose: Float64Array = contacts.positions.slice(0, 3 * count);
  const final = clear(pose);
  if (!final.success) return { ...final, value: null };
  let extension: number = 0;
  const valid: boolean = visitGarmentStrain(topology, pattern, pose, (_, ratio) => {
    extension = Math.max(extension, ratio - 1);
  });
  if (!valid || !(extension <= stretch))
    return refuseGeometry("measurement", "Unresolved material or excessive principal extension.",
      { path: "stretch", value: { extension, steps: result.steps } });
  const restored: Float64Array = new Float64Array(3 * count);
  for (let j: number = 0; j < pose.length; ++j)
    restored[3 * order[Math.floor(j / 3)]! + j % 3] = pose[j]!;
  return {
    success: true,
    value: { positions: restored, steps: result.steps, speed: result.acceleration * period },
  };
}
