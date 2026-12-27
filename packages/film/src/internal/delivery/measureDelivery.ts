import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieExportFeature,
  AutoMovieExportMetric,
  IAutoMovieCompilerLocated,
  IAutoMovieExportError,
  IAutoMovieExportOptions,
  IAutoMovieExportOutcome,
  IAutoMovieFilmDeliveryPlan,
  IAutoMovieResult,
} from "@automovie/interface";

import { DELIVERY_PROPERTIES } from "./DELIVERY_PROPERTIES";
import type { IDeliveryCapture } from "./IDeliveryCapture";
import { deliveryFailure } from "./deliveryFailure";
import { deliveryTrackError } from "./deliveryTrackError";
import { measureDeliveryTrack } from "./measureDeliveryTrack";
import { reportDeliveryDisplacement } from "./reportDeliveryDisplacement";

/**
 * Compare a subject with what a file keeps of it, which holds numbers of 32 bits. A loss
 * beyond a budget, a loss without a grant and a source that contradicts itself are
 * findings of a delivery that stands. Fail where the file cannot hold the subject.
 *
 * @returns The prior outcomes and one for each measure.
 */
export function measureDelivery(
  resources: readonly IAutoMovieFilmDeliveryPlan.IResource[],
  captures: readonly IDeliveryCapture[],
  policy: Pick<IAutoMovieExportOptions, "budgets" | "allow">,
  prior: readonly IAutoMovieExportOutcome[],
): IAutoMovieResult<
  IAutoMovieExportOutcome[],
  IAutoMovieCompilerLocated<IAutoMovieExportError>,
  IAutoMovieExportOutcome[]
> {
  const outcomes: IAutoMovieExportOutcome[] = [...prior];
  const losses: ReturnType<typeof deliveryFailure>["errors"][number][] = [];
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
  for (const [i, { type, path, property, value }] of resources.entries()) {
    if (!property.startsWith("attributes/") || typeof value !== "object")
      continue;
    // The distance of a place is over its three axes, that of any other number its own.
    const width: number = property === "attributes/POSITION" ? 3 : 1;
    const lost: number[] = [0, 0, 0];
    let error: number = 0;
    for (let j: number = 0; j < value.length; j += width) {
      for (let k: number = 0; k < width; ++k) {
        const source: number = value[j + k]!;
        const kept: number = Math.fround(source);
        if (Math.abs(kept) === Infinity)
          return {
            ...deliveryFailure("A static attribute is greater than a number of 32 bits can be.", ["resources", i, j + k]),
            value: outcomes,
          };
        lost[k] = source - kept;
      }
      const [x, y, z]: number[] = lost;
      const squared: number = x! * x! + y! * y! + z! * z!;
      if (squared === 0 && x === 0 && y === 0 && z === 0) continue;
      // Outside these bounds a square loses its digits.
      const distance: number = squared >= 1e-300 && squared <= 1e300
        ? Math.sqrt(squared)
        : AutoMovieGeometryMath.hypot(x!, y!, z!);
      if (distance > error) error = distance;
    }
    const metric: AutoMovieExportMetric | undefined = METRICS[property];
    if (
      !metric ||
      !record(type === "skin" ? "influences" : type === "morph" ? "morph" : "geometry", metric, path, error, property, error)
    )
      losses.push(...deliveryFailure("A static conversion exceeds its authorized loss.", ["resources", i], "loss", error).errors);
  }
  for (const capture of captures) {
    const rotations: Map<number, number> = new Map();
    let stream: number = 0;
    for (const [i, law] of capture.laws.entries()) {
      const references: readonly IAutoMovieFilmDeliveryPlan.IChannel[] = capture.channels.slice(
        stream,
        stream += DELIVERY_PROPERTIES[law.path].streams.length,
      );
      const channels: readonly IAutoMovieFilmDeliveryPlan.IChannel[] = capture.snapshot
        ? references
        : references.map(
            (reference): IAutoMovieFilmDeliveryPlan.IChannel => ({
              ...reference,
              times: reference.times.map(Math.fround),
              values: reference.values.map((row): number[] =>
                row.map(Math.fround),
              ),
            }),
          );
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
      !reportDeliveryDisplacement(resources, document, capture, rotations, outcomes)
    )
      losses.push(...deliveryFailure("A rotation cannot be scoped to a finite descendant reach.").errors);
  }
  return {
    success: true,
    value: outcomes,
    ...(losses.length ? { warnings: losses } : {}),
  };
}

/** The measure of each vertex attribute. */
const METRICS: Readonly<Record<string, AutoMovieExportMetric | undefined>> = {
  "attributes/POSITION": "position-m",
  "attributes/NORMAL": "normal-component",
  "attributes/TEXCOORD_0": "uv-component",
  "attributes/COLOR_0": "linear-rgb",
  "attributes/WEIGHTS": "weight",
};
