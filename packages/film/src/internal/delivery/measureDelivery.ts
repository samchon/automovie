import type {
  AutoMovieExportFeature, AutoMovieExportMetric, IAutoMovieCompilerFilm, IAutoMovieExportOptions,
  IAutoMovieExportOutcome, IAutoMovieFilmDeliveryPlan,
} from "@automovie/interface";

import type { IDeliveryCapture } from "./IDeliveryCapture";
import { measureDeliveryTrack } from "./measureDeliveryTrack";
import { deliveryFailure } from "./deliveryFailure";
import { reportDeliveryDisplacement } from "./reportDeliveryDisplacement";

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
    const rotations: Map<number, number> = new Map();
    let stream: number = 0;
    for (const [i, law] of capture.laws.entries()) {
      const channels: IAutoMovieFilmDeliveryPlan.IChannel[] = [];
      for (let k: number = 0; k < (law.path === "coneAngle" ? 2 : 1); ++k) {
        const reference: IAutoMovieFilmDeliveryPlan.IChannel = capture.channels[stream++]!;
        const channel: IAutoMovieFilmDeliveryPlan.IChannel = actual.channels[slot++]!;
        if (reference.entryId !== channel.entryId || reference.type !== channel.type ||
          !same(reference.path, channel.path) || reference.pointer !== channel.pointer ||
          reference.node !== channel.node || reference.interpolation !== channel.interpolation ||
          (reference.type === "node" && (channel.type !== "node" || reference.property !== channel.property)) ||
          reference.times.length !== channel.times.length || channel.values.length !== channel.times.length)
          return deliveryFailure("The decoded track has a different target, interpolation or shape.", reference.path);
        for (const [j, t] of channel.times.entries()) {
          const knot: number = reference.times[j]!;
          const row: readonly number[] = channel.values[j]!;
          if (!(t >= 0 && Number.isFinite(t) && (j === 0 || t > channel.times[j - 1]!)) ||
            t !== (capture.snapshot ? knot : Math.fround(knot)) ||
            row.length !== reference.values[j]!.length || !row.every(Number.isFinite))
            return deliveryFailure("An encoded knot is missing, invalid or displaced.", [...reference.path, j]);
          for (const [axis, value] of row.entries()) {
            const original: number = reference.values[j]![axis]!;
            if (value !== (capture.snapshot ? original : Math.fround(original)))
              return deliveryFailure("A channel tuple differs from its source.", [...reference.path, j, axis]);
          }
        }
        channels.push(channel);
      }
      const first: number = outcomes.length;
      if (!measureDeliveryTrack(capture, i, channels, outcomes))
        return deliveryFailure("A source observation contradicts its track.", channels[0]!.path);
      if (channels[0]!.type === "node" && law.path === "rotation" && !capture.snapshot)
        rotations.set(channels[0]!.node, outcomes.length - 1);
      for (let j: number = first; j < outcomes.length; ++j) {
        const outcome: IAutoMovieExportOutcome = outcomes[j]!;
        const evidence: IAutoMovieExportOutcome["evidence"][number] = outcome.evidence[0]!;
        if (evidence.type !== "measured" || !Number.isFinite(evidence.maximum))
          return deliveryFailure("The decoded sample is not finite.", outcome.source);
        const budget: IAutoMovieExportOptions.IBudget | undefined = policy.budgets.find((item): boolean =>
          item.feature === outcome.feature && item.metric === evidence.metric);
        if (budget && (evidence.maximum > budget.maximum || (budget.coverage === "continuous" &&
          (evidence.bound === null || evidence.bound > budget.maximum))))
          return deliveryFailure("The track exceeds the requested coverage or budget.", outcome.source);
        if (outcome.status !== "preserved" && !policy.allow.some((item): boolean => item.feature === outcome.feature &&
          item.loss === outcome.status && (!item.source || same(item.source, outcome.source))))
          return deliveryFailure("The track has no matching loss grant.", outcome.source);
      }
    }
    const document: string = capture.segment.source ? capture.segment.entryId : captures[0]!.segment.entryId;
    if (rotations.size && !reportDeliveryDisplacement(expected.resources, document, capture, rotations, outcomes))
      return deliveryFailure("A rotation cannot be scoped to a finite descendant reach.");
  }
  return { success: true, value: { type: "accepted", outcomes, losses: [] } };
}
