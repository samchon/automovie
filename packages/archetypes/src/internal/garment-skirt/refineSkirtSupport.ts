import { AutoMovieCoreGarmentContact as Contact } from "@automovie/core";
import type { IAutoMovieGarmentWearer } from "@automovie/interface";

import type { AutoMovieArchetypeSkirt as Skirt } from "../../garment/AutoMovieArchetypeSkirt";
import type { ISkirtAttempt } from "./ISkirtAttempt";
import type { ISkirtEdge } from "./ISkirtEdge";
import type { ISkirtEnergy } from "./ISkirtEnergy";
import type { ISkirtPrediction } from "./ISkirtPrediction";
import type { ISkirtRelaxation } from "./ISkirtRelaxation";
import type { ISkirtRestart } from "./ISkirtRestart";
import { admitSkirtFit } from "./admitSkirtFit";
import { checkSkirtSupport } from "./checkSkirtSupport";
import { inspectSkirtStrain } from "./inspectSkirtStrain";
import { measureSkirtExtension } from "./measureSkirtExtension";
import { relaxSkirtSupport } from "./relaxSkirtSupport";
import { sameSkirtFeatures } from "./sameSkirtFeatures";
import { settleSkirt } from "./settleSkirt";
import { skirtError } from "./skirtError";
import { skirtSkinPlanes } from "./skirtSkinPlanes";

/**
 * Use a conservative threaded arrangement as an initializer only.
 * Refit the normal and both material points after each constrained solve.
 * Solver iterates are private. Only the delivered pose needs to satisfy
 * the full clearance, but no trial may pass through a skin triangle.
 */
export function refineSkirtSupport(
  cut: Skirt.ICut,
  support: Skirt.ISupport,
  wearer: IAutoMovieGarmentWearer,
  settings: ISkirtEnergy,
  p: Float64Array,
  pins: Float64Array,
  edges: ISkirtEdge[],
  indices: number[],
  guard: number,
  reserve: number,
  loads: Float64Array,
  entry: Float64Array,
): Skirt.Result<Skirt.IFit> {
  const { waist, clearance } = support;
  const threshold: number = reserve + guard;
  const thickness: number = settings.thickness!;
  const prepared = Contact.prepareStationary(
    wearer.positions,
    wearer.indices,
    p.length / 3,
  );
  if (!prepared.success) return prepared;
  const { check } = prepared.value;
  // In a time step the predicted pose in the end frame is a private
  // trial. Both published endpoints and their connecting chord are
  // checked separately at the full physical clearance.
  const startGap = settings.inertia ? 0 : clearance;
  const initial = check({
    cloth: { start: entry, end: entry, indices, deviation: 0 },
    clearance: startGap,
    selfClearance: thickness,
    collectSupport: true,
    activation: 2 * clearance - startGap,
    timeTolerance: 1,
    budget: 1,
  });
  if (!initial.success)
    return { success: false, value: null, errors: initial.errors };
  let steps: number = 0;
  let accepted: Float64Array = entry;
  let pairs = initial.value.support!;
  let last: ISkirtAttempt | undefined;
  let skin: Skirt.ISkinBalance | undefined;
  let prediction: ISkirtPrediction | undefined;
  let history: ISkirtRelaxation | undefined;
  // Retain the exact local coordinates of the certified threaded start.
  // Subtracting the waist again from world coordinates can lose bits.
  const seed: Float64Array = p.slice();
  let restart: ISkirtRestart | undefined;
  // Measure only the last rejected equilibrium, and only on failure.
  function diagnose() {
    if (!last) return undefined;
    let closest: Contact.ISupport | undefined;
    let active: number = 0;
    for (const pair of last.pairs) {
      if (!closest || pair.gap < closest.gap) closest = pair;
      if (pair.gap <= clearance + threshold) ++active;
    }
    const extension = measureSkirtExtension(last.fit.positions, edges);
    return {
      iteration: last.iteration,
      gap: closest ? closest.gap - clearance : null,
      stretch: extension.stretch,
      edge: extension.edge,
      strain: inspectSkirtStrain(
        cut,
        waist,
        settings,
        last.fit.positions,
        extension.edge,
      ),
      speed: last.fit.speed,
      acceleration: last.fit.balance?.acceleration,
      candidates: last.pairs.length,
      active,
      clothFace: closest?.cloth.face,
      skinFace: closest?.wearer.face,
      skin: last.skin,
    };
  }
  while (steps < settings.steps) {
    const planes = skirtSkinPlanes(pairs, indices, waist, wearer);
    const result = settleSkirt(
      cut,
      support,
      { ...settings, steps: settings.steps - steps },
      p,
      pins,
      edges,
      planes,
      reserve,
      loads,
      prediction,
    );
    if (!result.success) return { ...result, errors: result.errors.map((
      error,
    ) => {
      const local = error.value;
      if (error.path !== "steps" || !local || typeof local !== "object" ||
          !("steps" in local) || typeof local.steps !== "number") return error;
      return { ...error, value: {
        budget: settings.steps, spent: steps + local.steps, local, last: diagnose(), restart,
      } };
    }) };
    if (result.value.type === "restart") {
      // Discard the extrapolated branch, including its contacts. No
      // further prediction crosses a support change, so this can happen
      // only once. The new descent spends the remaining budget.
      steps += result.value.steps;
      restart = { ...result.value, steps };
      p.set(seed);
      accepted = entry;
      pairs = initial.value.support!;
      prediction = undefined;
      history = undefined;
      continue;
    }
    const { positions: trial, steps: consumed } = result.value.type === "refresh"
      ? result.value
      : result.value.fit;
    steps += consumed;
    // A static Newton step is not a playback interval. Preserve the side
    // of the obstacle during the search, then test all physical clearances
    // and loads afresh before publishing any result.
    let full: boolean = true;
    for (;;) {
      const path = check({
        cloth: { start: accepted, end: trial, indices, deviation: 0 },
        clearance: 0,
        selfClearance: thickness,
        activation: 2 * clearance,
        collectSupport: true,
        timeTolerance: Number.EPSILON,
        budget: 53,
      });
      if (path.success) {
        pairs = path.value.support!;
        break;
      }
      if (++steps >= settings.steps) return { success: false, value: null, errors: [
        ...path.errors, skirtError("steps", { budget: settings.steps, spent: steps, last: diagnose(), restart },
          "a clear trial within the step budget"),
      ] };
      full = false;
      let changed: boolean = false;
      for (let i: number = pins.length; i < p.length; i += 3) {
        for (let j: number = i; j < i + 3; ++j) {
          trial[j] = (accepted[j]! + trial[j]!) / 2;
          if (trial[j] !== accepted[j]) changed = true;
        }
        p[i] = trial[i]! - waist.x;
        p[i + 1] = trial[i + 1]! - waist.y;
        p[i + 2] = trial[i + 2]! - waist.z;
      }
      if (!changed) return { success: false, value: null, errors: path.errors };
    }
    const anchor: Float64Array = accepted;
    accepted = trial;
    // A contact requery alone is not a gradient restart. Carry only the
    // predicted iterate through a fully accepted move. Rebuild the metric
    // and project it onto the new constraints before it can be accepted.
    prediction =
      !restart && full && result.value.type === "refresh" ? result.value.prediction : undefined;
    if (!full || result.value.type === "refresh") {
      history = undefined;
      continue;
    }
    // A frozen-plane equilibrium is not a wearable pose. Retain its evidence
    // for the next failed solve, without measuring rejected edges on success.
    const { fit } = result.value;
    if (pairs.some((pair) => pair.gap < clearance)) {
      last = { iteration: steps, fit, pairs };
      if (steps >= settings.steps) continue;
      // Only alternate between fully solved proposals with the same
      // contact features. A changed support starts a new secant.
      const active = pairs.filter(({ gap }) => gap <= clearance + threshold);
      history = relaxSkirtSupport(anchor, trial, active, history);
      const { fraction, delta } = history;
      if (fraction < 1) {
        const q: Float64Array = anchor.map((x, i) => x + fraction * delta[i]!);
        // The sweep already certified this chord. Re-query the actual
        // witnesses at its interior point before another force solve.
        const query = check({
          cloth: { start: q, end: q, indices, deviation: 0 },
          clearance: 0,
          selfClearance: thickness,
          activation: 2 * clearance,
          collectSupport: true,
          timeTolerance: 1,
          budget: 1,
        });
        ++steps;
        if (!query.success) {
          history = undefined;
          continue;
        }
        accepted = q;
        pairs = query.value.support!;
        if (
          !sameSkirtFeatures(active, pairs.filter(({ gap }) => gap <= clearance + threshold))
        )
          history = undefined;
        for (let i: number = pins.length; i < p.length; i += 3) {
          p[i] = q[i]! - waist.x;
          p[i + 1] = q[i + 1]! - waist.y;
          p[i + 2] = q[i + 2]! - waist.z;
        }
      }
      continue;
    }
    history = undefined;
    const active = pairs.filter(({ gap }) => gap <= clearance + threshold);
    skin =
      checkSkirtSupport(cut, settings, indices, loads, active, 0, fit.positions, settings.friction);
    last = { iteration: steps, fit, pairs, skin };
    if (skin.status !== "balanced") continue;
    const final = check({
      cloth: { start: trial, end: trial, indices, deviation: 0 },
      clearance,
      selfClearance: thickness,
      activation: 0,
      timeTolerance: 1,
      budget: 1,
    });
    if (!final.success) continue;
    return admitSkirtFit(
      { ...result.value.fit, clearance, steps, skin },
      edges,
      settings.stretch,
      { cut, support, settings, loads },
    );
  }
  return {
    success: false,
    value: null,
    errors: [
      skirtError(
        "skin",
        { budget: settings.steps, spent: steps, last: diagnose(), restart },
        "normal support from the actual skin within the step budget",
      ),
    ],
  };
}
