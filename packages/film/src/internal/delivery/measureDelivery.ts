import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieExportFeature,
  AutoMovieExportMetric,
  IAutoMovieCompilerFilm,
  IAutoMovieExportOptions,
  IAutoMovieExportOutcome,
  IAutoMovieFilmDeliveryPlan,
} from "@automovie/interface";

import { DELIVERY_PROPERTIES } from "./DELIVERY_PROPERTIES";
import type { IDeliveryCapture } from "./IDeliveryCapture";
import { deliveryFailure } from "./deliveryFailure";
import { deliveryTrackError } from "./deliveryTrackError";
import { measureDeliveryTrack } from "./measureDeliveryTrack";
import { reportDeliveryDisplacement } from "./reportDeliveryDisplacement";

/**
 * Compare the decoded file with the plan. A loss beyond a budget, a loss
 * without a grant and a source that contradicts itself are findings of a
 * delivery that stands. Fail where the file is not the planned one.
 */
export function measureDelivery(
  expected: IAutoMovieFilmDeliveryPlan.IContent,
  actual: IAutoMovieFilmDeliveryPlan.IContent,
  captures: readonly IDeliveryCapture[],
  policy: Pick<IAutoMovieExportOptions, "budgets" | "allow">,
  prior: readonly IAutoMovieExportOutcome[],
): ReturnType<IAutoMovieCompilerFilm["assessDelivery"]> {
  const outcomes: IAutoMovieExportOutcome[] = [...prior];
  const losses: ReturnType<typeof deliveryFailure>["errors"][number][] = [];
  function fail(
    ...args: Parameters<typeof deliveryFailure>
  ): ReturnType<IAutoMovieCompilerFilm["assessDelivery"]> {
    return { ...deliveryFailure(...args), value: structuredClone(outcomes) };
  }
  function same(a: readonly string[], b: readonly string[]): boolean {
    return a.length === b.length &&
      a.every((
      part: string,
      i: number,
    ): boolean => b[i] === part);
  }
  function record(feature: AutoMovieExportFeature, metric: AutoMovieExportMetric,
    path: readonly string[], maximum: number, witness: string, bound: number | null): boolean {
    outcomes.push({
      source: path,
      feature,
      status: maximum > 0 ? "approximated" : "preserved",
      destination: null,
      evidence: [
        {
          type: "measured",
          metric,
          maximum,
          witness: [...path, witness],
          bound,
        },
      ],
    });
    const budget: IAutoMovieExportOptions.IBudget | undefined = policy.budgets.find((
      item,
    ): boolean =>
      item.feature === feature && item.metric === metric);
    // Own-arithmetic overflow sentinel check on recorded error maximum.
    if (maximum === Infinity || (budget && (maximum > budget.maximum ||
      (budget.coverage === "continuous" &&
        (bound === null ||
        bound > budget.maximum))))) return false;
    if (maximum > 0 && !policy.allow.some((item): boolean => item.feature === feature && item.loss === "approximated" &&
      (!item.source || same(item.source, path)))) return false;
    return true;
  }
  if (
    actual.resources.length !== expected.resources.length ||
    actual.channels.length !== expected.channels.length
  )
    return fail("A static binding or channel was added or omitted.");
  for (const [i, source] of expected.resources.entries()) {
    const decoded: IAutoMovieFilmDeliveryPlan.IResource = actual.resources[i]!;
    if (
      source.type !== decoded.type ||
      source.property !== decoded.property ||
      !same(source.path, decoded.path)
    )
      return fail("A static target changed identity or position.", ["resources", i]);
    const a: typeof source.value = source.value;
    const b: typeof decoded.value = decoded.value;
    if (typeof a !== "object" || typeof b !== "object") {
      if (a !== b)
        return fail("A resource link or static attribute changed.", ["resources", i]);
      continue;
    }
    if (
      a.length !== b.length ||
      (a instanceof
      Uint8Array) !== (b instanceof
      Uint8Array)
    )
      return fail("A static attribute changed shape.", ["resources", i]);
    const attribute: boolean = source.property.startsWith("attributes/");
    let error: number = 0;
    const position: boolean = source.property === "attributes/POSITION" ||
      source.property === "translation";
    if (!attribute) {
      for (let j: number = 0; j < a.length; ++j)
        if (a[j] !== b[j])
          return fail("A static attribute differs from the captured value.", ["resources", i, j]);
      continue;
    }
    if (a instanceof Float32Array && b instanceof Float32Array) {
      for (let j: number = 0; j < a.length; ++j) {
        const bv: number = b[j]!;
        // Binary32 overflow check on float32-narrowed attribute comparison.
        if (a[j] !== bv || Math.abs(bv) === Infinity)
          return fail("A static attribute differs from the captured value.", ["resources", i, j]);
      }
    } else if (position) {
      const aligned: number = a.length - (a.length % 3);
      for (let j: number = 0; j < aligned; j += 3) {
        const a0: number = a[j]!;
        const b0: number = b[j]!;
        // Binary32 overflow check on float32-narrowed attribute comparison.
        if (Math.fround(a0) !== b0 || Math.abs(b0) === Infinity)
          return fail("A static attribute differs from the captured value.", ["resources", i, j]);
        const a1: number = a[j + 1]!;
        const b1: number = b[j + 1]!;
        if (Math.fround(a1) !== b1 || Math.abs(b1) === Infinity)
          return fail("A static attribute differs from the captured value.", ["resources", i, j + 1]);
        const a2: number = a[j + 2]!;
        const b2: number = b[j + 2]!;
        if (Math.fround(a2) !== b2 || Math.abs(b2) === Infinity)
          return fail("A static attribute differs from the captured value.", ["resources", i, j + 2]);
        const dx: number = a0 - b0;
        const dy: number = a1 - b1;
        const dz: number = a2 - b2;
        if (dx !== 0 || dy !== 0 || dz !== 0) {
          const sq: number = dx * dx + dy * dy + dz * dz;
          const distance: number =
            sq >= 1e-300 && sq <= 1e300
              ? Math.sqrt(sq)
              : AutoMovieGeometryMath.hypot(dx, dy, dz);
          if (distance > error) error = distance;
        }
      }
      for (let j: number = aligned; j < a.length; ++j) {
        const av: number = a[j]!;
        const bv: number = b[j]!;
        if (Math.fround(av) !== bv || Math.abs(bv) === Infinity)
          return fail("A static attribute differs from the captured value.", ["resources", i, j]);
        const d: number = Math.abs(av - bv);
        if (d > error) error = d;
      }
    } else {
      for (let j: number = 0; j < a.length; ++j) {
        const av: number = a[j]!;
        const bv: number = b[j]!;
        // Binary32 overflow check on float32-narrowed attribute comparison.
        if (Math.fround(av) !== bv || Math.abs(bv) === Infinity)
          return fail("A static attribute differs from the captured value.", ["resources", i, j]);
        const d: number = Math.abs(av - bv);
        if (d > error) error = d;
      }
    }
    const metric: AutoMovieExportMetric | null = position
      ? "position-m"
      : source.property === "attributes/NORMAL"
        ? "normal-component"
        : source.property === "attributes/TEXCOORD_0"
          ? "uv-component"
          : source.property === "attributes/COLOR_0"
            ? "linear-rgb"
            : source.property === "attributes/WEIGHTS"
              ? "weight"
              : null;
    if (
      !metric ||
      !record(source.type === "skin" ? "influences" : source.type === "morph" ? "morph" : "geometry", metric, source.path, error, source.property, error)
    )
      losses.push(...deliveryFailure("A static conversion exceeds its authorized loss.", ["resources", i], "loss", error).errors);
  }
  let slot: number = 0;
  for (const capture of captures) {
    const rotations: Map<number, number> = new Map();
    let stream: number = 0;
    for (const [i, law] of capture.laws.entries()) {
      const channels: IAutoMovieFilmDeliveryPlan.IChannel[] = [];
      const references: IAutoMovieFilmDeliveryPlan.IChannel[] = [];
      for (
        let k: number = 0;
        k < DELIVERY_PROPERTIES[law.path].streams.length;
        ++k
      ) {
        const reference: IAutoMovieFilmDeliveryPlan.IChannel = capture.channels[stream++]!;
        const channel: IAutoMovieFilmDeliveryPlan.IChannel = actual.channels[slot++]!;
        if (reference.entryId !== channel.entryId || reference.type !== channel.type ||
          !same(reference.path, channel.path) || reference.pointer !== channel.pointer ||
          reference.node !== channel.node || reference.interpolation !== channel.interpolation ||
          (reference.type === "node" &&
            (channel.type !== "node" ||
            reference.property !== channel.property)) ||
          reference.times.length !== channel.times.length || channel.values.length !== channel.times.length)
          return fail("The decoded track has a different target, interpolation or shape.", reference.path);
        const times: readonly number[] = channel.times;
        const refTimes: readonly number[] = reference.times;
        const values: readonly (readonly number[])[] = channel.values;
        const refValues: readonly (readonly number[])[] = reference.values;
        const snapshot: boolean = capture.snapshot;
        for (let j: number = 0; j < times.length; ++j) {
          const t: number = times[j]!;
          const knot: number = refTimes[j]!;
          const row: readonly number[] = values[j]!;
          const refRow: readonly number[] = refValues[j]!;
          if (t < 0 || (j > 0 && t <= times[j - 1]!) ||
            t !== (snapshot ? knot : Math.fround(knot)) ||
            row.length !== refRow.length)
            return fail("An encoded knot is missing, invalid or displaced.", [...reference.path, j]);
          for (let axis: number = 0; axis < row.length; ++axis) {
            const value: number = row[axis]!;
            const original: number = refRow[axis]!;
            if (value !== (snapshot ? original : Math.fround(original)))
              return fail("A channel tuple differs from its source.", [...reference.path, j, axis]);
          }
        }
        channels.push(channel);
        references.push(reference);
      }
      const first: number = outcomes.length;
      const problem: ReturnType<typeof measureDeliveryTrack> = measureDeliveryTrack(
        capture,
        i,
        channels,
        references,
        outcomes,
      );
      if (problem)
        losses.push(...deliveryFailure(problem, channels[0]!.path).errors);
      if (
        outcomes.length > first &&
        channels[0]!.type === "node" &&
        DELIVERY_PROPERTIES[law.path].measure === "turn" &&
        !capture.snapshot
      )
        rotations.set(channels[0]!.node, outcomes.length - 1);
      for (let j: number = first; j < outcomes.length; ++j) {
        const outcome: IAutoMovieExportOutcome = outcomes[j]!;
        const evidence: IAutoMovieExportOutcome["evidence"][number] = outcome.evidence[0]!;
        // Own-arithmetic overflow sentinel check from track/reduction residuals.
        if (evidence.type !== "measured" || evidence.maximum === Infinity) {
          losses.push(
            ...deliveryFailure("The decoded sample is not finite.", outcome.source).errors,
          );
          continue;
        }
        const budget: IAutoMovieExportOptions.IBudget | undefined = policy.budgets.find((
          item,
        ): boolean =>
          item.feature === outcome.feature && item.metric === evidence.metric);
        if (budget && (evidence.maximum > budget.maximum || (budget.coverage === "continuous" &&
          (evidence.bound === null || evidence.bound > budget.maximum))))
          losses.push(...deliveryFailure(deliveryTrackError("loss", JSON.stringify(outcome.source),
            budget.coverage === "continuous" ? evidence.bound : evidence.maximum,
            `${budget.coverage} ${budget.metric} at most ${budget.maximum}`,
            "The track exceeds the requested coverage or budget.", "Improve the conversion or change the requested coverage."),
          outcome.source).errors);
        else if (outcome.status !== "preserved" && !policy.allow.some((
          item,
        ): boolean => item.feature === outcome.feature &&
          item.loss === outcome.status && (!item.source || same(item.source, outcome.source))))
          losses.push(...deliveryFailure("The track has no matching loss grant.", outcome.source, "loss", outcome.feature).errors);
      }
    }
    const document: string = capture.segment.source
      ? capture.segment.entryId
      : captures[0]!.segment.entryId;
    if (
      rotations.size &&
      !reportDeliveryDisplacement(expected.resources, document, capture, rotations, outcomes)
    )
      losses.push(...deliveryFailure("A rotation cannot be scoped to a finite descendant reach.").errors);
  }
  return {
    success: true,
    value: { type: "accepted", outcomes, losses: [] },
    ...(losses.length ? { warnings: losses } : {}),
  };
}
