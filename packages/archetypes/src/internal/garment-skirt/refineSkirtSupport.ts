import { AutoMovieCoreGarmentContact as Contact } from "@automovie/core";
import type { IAutoMovieGarmentWearer } from "@automovie/interface";

import type { AutoMovieArchetypeSkirt as Skirt } from "../../garment/AutoMovieArchetypeSkirt";
import type { ISkirtEdge } from "./ISkirtEdge";
import type { ISkirtPrediction } from "./ISkirtPrediction";
import { admitSkirtFit } from "./admitSkirtFit";
import { checkSkirtSupport } from "./checkSkirtSupport";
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
  settings: Skirt.ISettings | Skirt.IMaterialSettings,
  p: Float64Array,
  pins: Float64Array,
  edges: ISkirtEdge[],
  indices: number[],
  guard: number,
  reserve: number,
  loads: Float64Array,
  entry: Float64Array,
  candidates: readonly Contact.ISupport[],
): Skirt.Result<Skirt.IFit> {
  const { waist, clearance } = support;
  const threshold: number = reserve + guard;
  const world = { start: wearer.positions, end: wearer.positions, indices: wearer.indices, deviation: 0 };
  const thickness: number = "fabric" in settings ? settings.fabric.thickness : settings.thickness!;
  let steps: number = 0;
  let accepted: Float64Array = entry;
  let pairs = candidates;
  let skin: Skirt.ISkinBalance | undefined;
  let prediction: ISkirtPrediction | undefined;
  while (steps < settings.steps) {
    const planes = skirtSkinPlanes(pairs, indices, waist, wearer);
    const result = settleSkirt(cut, support, { ...settings, steps: settings.steps - steps },
      p, pins, edges, planes, reserve, loads, prediction);
    if (!result.success) return result;
    const { positions: trial, steps: consumed } = result.value.type === "refresh" ? result.value : result.value.fit;
    steps += consumed;
    // A static Newton step is not a playback interval. Preserve the side
    // of the obstacle during the search, then test all physical clearances
    // and loads afresh before publishing any result.
    let full: boolean = true;
    for (;;) {
      const path = Contact.check({
        cloth: { start: accepted, end: trial, indices, deviation: 0 }, wearer: world,
        clearance: 0, selfClearance: thickness, activation: 2 * clearance,
        collectSupport: true, timeTolerance: Number.EPSILON, budget: 53,
      });
      if (path.success) {
        pairs = path.value.support!;
        break;
      }
      if (++steps >= settings.steps) return { success: false, value: null, errors: path.errors };
      full = false;
      let changed: boolean = false;
      for (let i: number = pins.length; i < p.length; i += 3) {
        for (let j: number = i; j < i + 3; ++j) {
          trial[j] = (accepted[j]! + trial[j]!) / 2;
          if (trial[j] !== accepted[j]) changed = true;
        }
        p[i] = trial[i]! - waist.x;
        p[i+1] = trial[i+1]! - waist.y;
        p[i+2] = trial[i+2]! - waist.z;
      }
      if (!changed) return { success: false, value: null, errors: path.errors };
    }
    accepted = trial;
    // A contact requery alone is not a gradient restart. Carry only the
    // predicted iterate through a fully accepted move. Rebuild the metric
    // and project it onto the new constraints before it can be accepted.
    prediction = full && result.value.type === "refresh" ? result.value.prediction : undefined;
    if (!full || result.value.type === "refresh" || pairs.some((pair) => pair.gap < clearance)) continue;
    const active = pairs.filter(({ gap }) => gap <= clearance + threshold);
    skin = checkSkirtSupport(cut, settings, indices, loads, active, 0);
    if (skin.status !== "balanced") continue;
    const final = Contact.check({
      cloth: { start: trial, end: trial, indices, deviation: 0 }, wearer: world,
      clearance, selfClearance: thickness, activation: 0, timeTolerance: 1, budget: 1,
    });
    if (!final.success) continue;
    return admitSkirtFit({ ...result.value.fit, clearance, steps, skin }, edges, settings.stretch);
  }
  return { success: false, value: null, errors: [skirtError("skin", skin,
    "normal support from the actual skin within the step budget")] };
}
