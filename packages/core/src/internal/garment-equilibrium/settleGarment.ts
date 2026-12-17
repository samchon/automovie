import type { IAutoMovieGarmentTopology } from "@automovie/interface";

import { AutoMovieCoreGarmentContact as Contact } from "../../garment/AutoMovieCoreGarmentContact";
import type { AutoMovieCoreGarmentEquilibrium as Equilibrium } from "../../garment/AutoMovieCoreGarmentEquilibrium";
import { AutoMovieCoreGarmentFabric as Fabric } from "../../garment/AutoMovieCoreGarmentFabric";
import { AutoMovieCoreSoftMaxIterations } from "../../soft/AutoMovieCoreSoftMaxIterations";
import { AutoMovieCoreSoftMaxSteps } from "../../soft/AutoMovieCoreSoftMaxSteps";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { equilibrateGarment } from "./equilibrateGarment";
import { garmentSkinPlanes } from "./garmentSkinPlanes";
import { inspectGarmentStep } from "./inspectGarmentStep";
import { prepareGarmentLimit } from "./prepareGarmentLimit";
import { prepareGarmentProjection } from "./prepareGarmentProjection";
import { visitGarmentStrain } from "./visitGarmentStrain";

/** Keep draw order and chart seams intact. Only the solver's physical degrees of freedom are permuted. */
export function settleGarment(
  input: Equilibrium.IRequest,
): Equilibrium.Result<Equilibrium.IFit> {
  const { pattern, fabric, positions, pins, wearer, origin, length, clearance,
    speed, steps, iterations, stretch, inextensible } = input;
  const source = input.topology;
  const count = source.masses.length;
  const fixed = new Set(pins);
  if (positions.length !== 3 * count || !fixed.size || fixed.size >= count || fixed.size !== pins.length ||
      pins.some((v) => !(Number.isInteger(v) && v >= 0 && v < count)) ||
      source.masses.some((m) => !(m > 0 && Number.isFinite(m))))
    return refuseGeometry("mesh", "Supply physical positions, positive masses and distinct fixed particles.", { path: "pins" });
  if (!(length > 0 && clearance >= fabric.thickness / 2 && speed > 0 && stretch >= 0 &&
      [origin.x, origin.y, origin.z, length, clearance, speed, stretch].every(Number.isFinite) &&
      Number.isSafeInteger(steps) && steps > 0 && steps <= AutoMovieCoreSoftMaxSteps &&
      Number.isSafeInteger(iterations) && iterations > 0 && iterations <= AutoMovieCoreSoftMaxIterations) ||
      (inextensible && !(typeof inextensible.source === "string" && inextensible.source.trim() &&
        inextensible.limit > 0 && Number.isFinite(inextensible.limit))))
    return refuseGeometry("measurement", "Supply a valid support, material limits and solve budget.", { path: "settings" });
  const order = [...pins];
  for (let i: number = 0; i < count; ++i) if (!fixed.has(i)) order.push(i);
  const local = new Uint32Array(count);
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
  const { unresolvedFaces, averagedFaces } = prepared.value;
  if (fabric.bending && (unresolvedFaces.length || averagedFaces.length))
    return refuseGeometry("measurement", "Require resolved bending stencils.", {
      path: "curvature", value: { unresolvedFaces, averagedFaces },
    });
  const potential = prepared.value.potential();
  const inverse = potential.diagonal.map((k, i) => i < pins.length ? 0 : 1 / k);
  if (!inverse.every(Number.isFinite))
    return refuseGeometry("measurement", "A free particle lacks a finite elastic response.", { path: "topology" });
  const indices = topology.indices.map((j) => topology.particles[j]!);
  const projectStretch = inextensible &&
    prepareGarmentLimit(topology, pins.length, inextensible.limit);
  const snapshot = Contact.prepareStationary(
    wearer.positions,
    wearer.indices,
    count,
  );
  if (!snapshot.success) return snapshot;
  const { check } = snapshot.value;
  const world = new Float64Array(3 * count);
  const frame = [origin.x, origin.y, origin.z];
  const p = new Float64Array(world.length);
  let scale = Math.max(1, length, ...frame.map(Math.abs));
  for (let i: number = 0; i < wearer.positions.length; ++i)
    scale = Math.max(scale, Math.abs(wearer.positions[i]!));
  for (let j: number = 0; j < p.length; ++j) {
    world[j] = positions[3 * order[Math.floor(j / 3)]! + j % 3]!;
    p[j] = world[j]! - frame[j % 3]!;
    scale = Math.max(scale, Math.abs(world[j]!));
  }
  const guard = 192 * Number.EPSILON * scale;
  const selfClearance = fabric.thickness;
  const initial = check({
    cloth: { start: world, end: world, indices, deviation: 0 },
    selfClearance,
    clearance,
    activation: clearance,
    collectSupport: true,
    timeTolerance: 1,
    budget: 1,
  });
  if (!initial.success) return { ...initial, value: null };
  const loads = new Float64Array(p.length);
  let pairs = initial.value.support!;
  let accepted: Float64Array = world;
  let prediction: Equilibrium.IPrediction | undefined;
  let spent = 0;
  const massInverse = Float64Array.from(topology.masses, (m) => 1 / m);
  while (spent < steps) {
    const planes = garmentSkinPlanes(pairs, indices, origin, wearer);
    const result = equilibrateGarment(
      topology,
      length,
      origin,
      clearance,
      {
        inverse,
        potential,
        projectStretch,
        sweep: indices,
        thickness: selfClearance,
        springs: [],
        speed,
        iterations,
        steps: steps - spent,
      },
      p,
      pins.length,
      planes,
      guard,
      loads,
      prediction,
    );
    if (!result.success) return result;
    const state = result.value;
    spent += state.steps;
    prediction = undefined;
    if (state.type === "restart") continue;
    const trial = state.type === "refresh"
      ? state.positions
      : p.map((x, j) => x + frame[j % 3]!);
    trial.set(world.subarray(0, 3 * pins.length));
    let full = true;
    for (;;) {
      const path = check({
        cloth: { start: accepted, end: trial, indices, deviation: 0 },
        selfClearance,
        clearance: 0,
        activation: 2 * clearance,
        collectSupport: true,
        timeTolerance: Number.EPSILON,
        budget: 53,
      });
      if (path.success) {
        pairs = path.value.support!;
        break;
      }
      if (++spent >= steps) return { ...path, value: null };
      full = false;
      for (let j: number = 3 * pins.length; j < p.length; ++j)
        trial[j] = (accepted[j]! + trial[j]!) / 2;
    }
    accepted = trial;
    for (let j: number = 0; j < p.length; ++j) p[j] = trial[j]! - frame[j % 3]!;
    if (!full) continue;
    if (state.type === "refresh") {
      prediction = state.prediction;
      continue;
    }
    if (pairs.some((pair) => pair.gap < clearance)) continue;
    // Remove support only along current compressive normals. The frozen
    // projection's own reactions cannot certify the updated material points.
    const active = pairs.filter((pair) => pair.gap <= clearance + 2 * guard);
    const polar = active.map(({ cloth, normal }) => ({
      x: -normal.x,
      y: -normal.y,
      z: -normal.z,
      offset: 0,
      weights: cloth.weights,
      corners: indices.slice(3 * cloth.face, 3 * cloth.face + 3),
    }));
    const residual = loads.map((f, j) =>
      j < 3 * pins.length ? 0 : f * massInverse[Math.floor(j / 3)]!,
    );
    if (
      !prepareGarmentProjection(count, pins.length, polar, 0, 0, massInverse)(residual)
    )
      continue;
    let peak = 0;
    for (let i: number = 3 * pins.length; i < residual.length; i += 3)
      peak =
        Math.max(peak, Math.hypot(residual[i]!, residual[i + 1]!, residual[i + 2]!));
    const drift = peak * Math.sqrt(length / 9.80665);
    if (!(drift <= speed)) continue;
    const final = check({
      cloth: { start: trial, end: trial, indices, deviation: 0 },
      selfClearance,
      clearance,
      activation: 0,
      timeTolerance: 1,
      budget: 1,
    });
    if (!final.success) return { ...final, value: null };
    let extension = 0;
    const valid = visitGarmentStrain(topology, pattern, trial, (_, ratio) => {
      extension = Math.max(extension, ratio - 1);
    });
    if (!valid || !(extension <=
      Math.min(stretch, inextensible?.limit ?? Infinity)) ||
        inspectGarmentStep(indices, trial, trial) !== null)
      return refuseGeometry("measurement", "Unresolved material or excessive principal extension.",
        { path: "stretch", value: { extension, spent } });
    const restored = new Float64Array(p.length);
    for (let j: number = 0; j < trial.length; ++j)
      restored[3 * order[Math.floor(j / 3)]! + j % 3] = trial[j]!;
    return {
      success: true,
      value: {
        positions: restored,
        steps: spent,
        speed: Math.max(state.speed, drift),
      },
    };
  }
  return refuseGeometry(
    "measurement",
    "No equilibrium on the actual skin within budget.",
    { path: "steps", value: spent },
  );
}
