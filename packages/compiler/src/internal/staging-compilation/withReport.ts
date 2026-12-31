import type {
  IAutoMovieStagingDemand,
  IAutoMovieTolerance,
} from "@automovie/interface";

import type { AutoMovieCompilerStagingCompilation } from "../../services/AutoMovieCompilerStagingCompilation";

/**
 * Canonicalize effective demands before the first record lookup. Only a compilation
 * needs to distinguish an untested report from a checked one.
 */
export function withReport<Input extends Pick<AutoMovieCompilerStagingCompilation.IRequest, "demand">>(
  input: Input,
  baseTolerance?: IAutoMovieTolerance,
  purpose: "compile" | "play" = "play",
): Input {
  if (input.demand === undefined) return input;
  const { demand, ...source } = input;
  const {
    report,
    tolerance,
    outputs,
    point,
    horizon,
    ...rest
  } = demand;
  let normalizedTolerance: Partial<IAutoMovieTolerance> | undefined;
  if (tolerance !== undefined) {
    const distance: number | undefined =
      tolerance.distance !== undefined &&
      (baseTolerance === undefined || tolerance.distance > baseTolerance.distance)
        ? tolerance.distance
        : undefined;
    const angle: number | undefined =
      tolerance.angle !== undefined &&
      (baseTolerance === undefined || tolerance.angle > baseTolerance.angle)
        ? tolerance.angle
        : undefined;
    if (distance !== undefined || angle !== undefined) {
      normalizedTolerance = {
        ...(distance !== undefined ? { distance } : {}),
        ...(angle !== undefined ? { angle } : {}),
      };
    }
  }
  const normalizedOutputs: readonly IAutoMovieStagingDemand.IOutput[] | undefined =
    outputs !== undefined ? canonicalOutputs(outputs) : undefined;
  const normalizedPoint: IAutoMovieStagingDemand.IPoint | undefined =
    point !== undefined
      ? {
          second: point.second === 0 ? 0 : point.second,
          // The default and the right side both take the incoming limit at the end.
          ...(point.side === "left" ? { side: point.side } : {}),
        }
      : undefined;
  // Only an explicit prefix extends to include its point. A point alone
  // lets the writer discard the prefix, even at the same second.
  const normalizedHorizon: number | undefined =
    horizon === undefined ? undefined : Math.max(0, horizon, normalizedPoint?.second ?? 0);
  const nextDemand = {
    ...rest,
    ...(purpose === "compile" && report === false ? { report: false } : {}),
    ...(normalizedTolerance !== undefined ? { tolerance: normalizedTolerance } : {}),
    ...(normalizedOutputs !== undefined ? { outputs: normalizedOutputs } : {}),
    ...(normalizedPoint !== undefined ? { point: normalizedPoint } : {}),
    ...(normalizedHorizon !== undefined ? { horizon: normalizedHorizon } : {}),
  };
  return {
    ...source,
    ...(Object.keys(nextDemand).length ? { demand: nextDemand } : {}),
  } as Input;
}

function canonicalOutputs(
  outputs: readonly IAutoMovieStagingDemand.IOutput[],
): readonly IAutoMovieStagingDemand.IOutput[] {
  const byBody = new Map<
    string,
    { links: Set<string> | null; channels: Set<string> | null }
  >();
  for (const out of outputs) {
    let acc = byBody.get(out.body);
    if (acc === undefined) {
      acc = {
        links: out.links === undefined ? null : new Set(out.links),
        channels: out.channels === undefined ? null : new Set(out.channels),
      };
      byBody.set(out.body, acc);
      continue;
    }
    if (out.links === undefined) acc.links = null;
    else if (acc.links !== null) {
      for (const link of out.links) acc.links.add(link);
    }
    if (out.channels === undefined) acc.channels = null;
    else if (acc.channels !== null) {
      for (const ch of out.channels) acc.channels.add(ch);
    }
  }
  return [...byBody.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([body, acc]): IAutoMovieStagingDemand.IOutput => ({
      body,
      ...(acc.links !== null
        ? { links: [...acc.links].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)) }
        : {}),
      ...(acc.channels !== null
        ? {
            channels: [...acc.channels].sort((a, b) =>
              a < b ? -1 : a > b ? 1 : 0,
            ),
          }
        : {}),
    }));
}
