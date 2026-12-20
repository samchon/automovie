import type {
  AutoMovieExportFeature, AutoMovieExportMetric, IAutoMovieCompilerFilm, IAutoMovieExportOptions,
  IAutoMovieExportOutcome, IAutoMovieFilmDeliveryPlan,
} from "@automovie/interface";

import type { IDeliveryCapture } from "./IDeliveryCapture";
import { decodeTuple } from "./decodeTuple";
import { deliveryFailure } from "./deliveryFailure";
import { trackMetric } from "./trackMetric";
import { trackResidual } from "./trackResidual";

export function measureDelivery(
  expected: IAutoMovieFilmDeliveryPlan.IContent,
  actual: IAutoMovieFilmDeliveryPlan.IContent,
  captures: readonly IDeliveryCapture[],
  policy: Pick<IAutoMovieExportOptions, "budgets" | "allow">,
  prior: readonly IAutoMovieExportOutcome[],
): ReturnType<IAutoMovieCompilerFilm["assessDelivery"]> {
  const outcomes: IAutoMovieExportOutcome[] = [...prior];
  function same(a: readonly string[], b: readonly string[]): boolean {
    return a.length === b.length && a.every((part: string, i: number): boolean => b[i] === part);
  }
  function record(feature: AutoMovieExportFeature, metric: AutoMovieExportMetric,
    path: readonly string[], maximum: number, witness: string, bound: number | null): boolean {
    const budget: IAutoMovieExportOptions.IBudget | undefined = policy.budgets.find((item): boolean =>
      item.feature === feature && item.metric === metric);
    if (!Number.isFinite(maximum) || (budget && (maximum > budget.maximum ||
      (budget.coverage === "continuous" && (bound === null || bound > budget.maximum))))) return false;
    if (maximum > 0 && !policy.allow.some((item): boolean => item.feature === feature && item.loss === "approximated" &&
      (!item.source || same(item.source, path)))) return false;
    outcomes.push({ source: path, feature, status: maximum > 0 ? "approximated" : "preserved", destination: null,
      evidence: [{ type: "measured", metric, maximum, witness: [...path, witness], bound }] });
    return true;
  }
  if (actual.resources.length !== expected.resources.length || actual.channels.length !== expected.channels.length)
    return deliveryFailure("A static binding or channel was added or omitted.");
  for (const [i, source] of expected.resources.entries()) {
    const decoded: IAutoMovieFilmDeliveryPlan.IResource = actual.resources[i]!;
    if (source.type !== decoded.type || source.property !== decoded.property || !same(source.path, decoded.path))
      return deliveryFailure("A static target changed identity or position.", ["resources", i]);
    const a: typeof source.value = source.value;
    const b: typeof decoded.value = decoded.value;
    if (typeof a !== "object" || typeof b !== "object") {
      if (a !== b) return deliveryFailure("A resource link or static attribute changed.", ["resources", i]);
      continue;
    }
    if (a.length !== b.length || (a instanceof Uint8Array) !== (b instanceof Uint8Array))
      return deliveryFailure("A static attribute changed shape.", ["resources", i]);
    let error: number = 0;
    const position: boolean = source.property === "attributes/POSITION" || source.property === "translation";
    for (let j: number = 0; j < a.length; ++j) {
      if (a[j] !== b[j] && Math.fround(a[j]!) !== b[j])
        return deliveryFailure("A static attribute differs from the captured value.", ["resources", i, j]);
      if (position && j % 3 === 2) error = Math.max(error,
        Math.hypot(a[j - 2]! - b[j - 2]!, a[j - 1]! - b[j - 1]!, a[j]! - b[j]!));
      else error = Math.max(error, Math.abs(a[j]! - b[j]!));
    }
    if (!error) continue;
    const metric: AutoMovieExportMetric | null = position ? "position-m" :
      source.property === "attributes/NORMAL" ? "normal-component" :
        source.property === "attributes/TEXCOORD_0" ? "uv-component" : null;
    if (!metric || !record("geometry", metric, source.path, error, source.property, error))
      return deliveryFailure("A static conversion exceeds its authorized loss.", ["resources", i]);
  }
  let slot: number = 0;
  for (const capture of captures) {
    for (const [j, reference] of capture.channels.entries()) {
      const channel: IAutoMovieFilmDeliveryPlan.IChannel = actual.channels[slot++]!;
      if (reference.entryId !== channel.entryId || reference.type !== channel.type ||
        !same(reference.path, channel.path) || reference.pointer !== channel.pointer ||
        reference.node !== channel.node || reference.interpolation !== channel.interpolation ||
        (reference.type === "node" && (channel.type !== "node" || reference.property !== channel.property)) ||
        reference.times.length !== channel.times.length || channel.values.length !== channel.times.length)
        return deliveryFailure("The decoded track has a different target, interpolation or shape.", reference.path);
      const property: string = reference.path[reference.path.length - 1]!;
      let timing: number = 0;
      let timingAt: number = 0;
      let unchanged: boolean = true;
      for (const [i, t] of channel.times.entries()) {
        const knot: number = reference.times[i]!;
        const row: readonly number[] = channel.values[i]!;
        if (!(t >= 0 && Number.isFinite(t) && (i === 0 || t > channel.times[i - 1]!)) ||
          (t !== knot && (channel.interpolation !== "LINEAR" || t !== Math.fround(knot))) ||
          row.length !== reference.values[i]!.length || !row.every(Number.isFinite))
          return deliveryFailure("An encoded knot is missing, invalid or displaced.", [...reference.path, i]);
        if (Math.abs(t - knot) > timing) {
          timing = Math.abs(t - knot);
          timingAt = i;
        }
        for (const [k, value] of row.entries()) {
          if (value === reference.values[i]![k]) continue;
          if (value !== Math.fround(reference.values[i]![k]!))
            return deliveryFailure("A channel tuple differs from its source.", [...reference.path, i, k]);
          unchanged = false;
        }
      }
      if (timing && !record("timing", "time-s", reference.path, timing, String(timingAt), timing))
        return deliveryFailure("Encoded timing exceeds the permitted displacement.", reference.path);
      let maximum: number = 0;
      let witness: number = 0;
      for (const [i, probe] of capture.segment.probes.entries()) {
        const tuple: readonly number[] = decodeTuple(channel, probe.second - capture.segment.origin, probe.side);
        const residual: number = trackResidual(property, capture.rows[i]![j]!, tuple);
        if (!Number.isFinite(residual)) return deliveryFailure("The decoded sample is not finite.", reference.path);
        if (residual > maximum) {
          maximum = residual;
          witness = probe.second;
        }
      }
      const bound: number | null = unchanged && !timing && !maximum && !capture.sampled.includes(j) ? 0 : null;
      if (!record("animation", trackMetric(property), reference.path, maximum, String(witness), bound))
        return deliveryFailure("Decoded animation exceeds the requested coverage or budget.", reference.path);
    }
  }
  return { success: true, value: { type: "accepted", outcomes, losses: [] } };
}
