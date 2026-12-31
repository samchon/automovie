import type {
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStaging,
  IAutoMovieStaging,
  IAutoMovieStagingDemand,
  IAutoMovieTolerance,
} from "@automovie/interface";

import { AutoMovieKinematicsMotionDemand } from "../../services/AutoMovieKinematicsMotionDemand";
import { traceMotionDemand } from "../least-work/traceMotionDemand";
import type { planLegOperations } from "./planLegOperations";

/**
 * Normalize a data-only `IAutoMovieStagingDemand` into horizon, tolerance
 * relaxation and traced kinematics motion demand.
 */
export function resolveDemand(
  demand?: IAutoMovieStagingDemand,
): resolveDemand.IResolved {
  const point: IAutoMovieStagingDemand.IPoint | null =
    demand?.point === undefined
      ? null
      : {
          second: Math.max(0, demand.point.second),
          ...(demand.point.side === undefined ? {} : { side: demand.point.side }),
        };
  const horizon: number =
    demand?.horizon !== undefined
      ? Math.max(0, demand.horizon, point?.second ?? 0)
      : point !== null
        ? point.second
        : Infinity;
  const pointOnly: boolean =
    point !== null && demand?.horizon === undefined && demand?.report !== true;

  function applyToStaging(staging: IAutoMovieStaging): IAutoMovieStaging {
    const requested: Partial<IAutoMovieTolerance> | undefined = demand?.tolerance;
    if (requested === undefined) return staging;
    const base: IAutoMovieTolerance = staging.tolerance;
    const distance: number = relax(base.distance, requested.distance);
    const angle: number = relax(base.angle, requested.angle);
    // The declared clock also sets minimum gaps between keys and decides which moments coincide.
    if (distance === base.distance && angle === base.angle) return staging;
    return { ...staging, tolerance: { distance, angle, time: base.time } };
  }

  function trace(
    staging: IAutoMovieResolvedStaging,
    reads: IAutoMovieResolvedReads,
    separated?: readonly (readonly number[])[],
    falling?: ReadonlySet<number>,
    plan?: ReturnType<typeof planLegOperations>,
    decisions?: AutoMovieKinematicsMotionDemand.IDemand,
  ): AutoMovieKinematicsMotionDemand.IDemand | null {
    const asked: readonly IAutoMovieStagingDemand.IOutput[] | undefined = demand?.outputs;
    if (asked === undefined) return null;
    // Only the complete ordered request without masks is the unrestricted demand.
    if (asked.length === staging.bodies.length && asked.length > 0 &&
      asked.every((one, i) => one.links === undefined && one.channels === undefined &&
        one.body === staging.bodies[i]!.id) &&
      new Set(asked.map((one) => one.body)).size === asked.length) return null;
    const outputs: AutoMovieKinematicsMotionDemand.IOutput[] = [];
    const bodies = new Map<string, number>();
    if (asked.length)
      for (const [index, { id }] of staging.bodies.entries())
        if (!bodies.has(id)) bodies.set(id, index);
    const byLink = new Map<number, Map<string, number>>();
    const byChannel = new Map<number, Map<string, number[]>>();
    for (const one of asked) {
      const bodyIndex = bodies.get(one.body);
      if (bodyIndex === undefined) continue;
      const body = staging.bodies[bodyIndex]!;
      let links: Int32Array | null = null;
      if (one.links !== undefined) {
        let names = byLink.get(bodyIndex);
        if (!names && one.links.length) {
          names = new Map();
          for (const [index, { id }] of body.rig.links.entries())
            if (!names.has(id)) names.set(id, index);
          byLink.set(bodyIndex, names);
        }
        links =
          Int32Array.from(one.links.flatMap((id) => names?.get(id) ?? []));
      }
      let channels: Int32Array | null = null;
      if (one.channels !== undefined) {
        let names = byChannel.get(bodyIndex);
        if (!names && one.channels.length) {
          names = new Map();
          for (const [index, { of, axis }] of body.rig.coordinates.entries()) {
            for (const label of axis === null ? [of] : [of, `${of}.${axis}`]) {
              const indices = names.get(label);
              if (indices) indices.push(index);
              else names.set(label, [index]);
            }
          }
          byChannel.set(bodyIndex, names);
        }
        channels =
          Int32Array.from(one.channels.flatMap((name) => names?.get(name) ?? []));
      }
      outputs.push({
        body: bodyIndex,
        links,
        channels,
        from: body.from,
        to: body.to,
      });
    }
    if (plan || separated || falling || decisions)
      return traceMotionDemand({ staging, reads, outputs }, separated, falling, plan, decisions);
    return AutoMovieKinematicsMotionDemand.trace({
      staging,
      reads,
      outputs,
    }).value;
  }

  return { horizon, point, pointOnly, applyToStaging, trace };
}

/** The result of {@link resolveDemand}. */
export declare namespace resolveDemand {
  /** What a consumer reads of a staging, ready for whoever plays it. */
  export interface IResolved {
    /** The second up to which it is read. */
    readonly horizon: number;

    /** Single sided point demand when requested, or `null`. */
    readonly point: IAutoMovieStagingDemand.IPoint | null;

    /** True when only a single sided point (without prefix horizon or report) is demanded. */
    readonly pointOnly: boolean;

    /** Take coarser spatial tolerances into the staging, preserving its declared clock. */
    readonly applyToStaging: (staging: IAutoMovieStaging) => IAutoMovieStaging;

    /**
     * Trace the outputs through one reading. `null`, everything is asked.
     *
     * What the clock has told can be named: the groups of bodies whose solids exist together, and the
     * bodies with solids that follow their own mechanics.
     */
    readonly trace: (
      staging: IAutoMovieResolvedStaging,
      reads: IAutoMovieResolvedReads,
      separated?: readonly (readonly number[])[],
      falling?: ReadonlySet<number>,
      plan?: ReturnType<typeof planLegOperations>,
      decisions?: AutoMovieKinematicsMotionDemand.IDemand,
    ) => AutoMovieKinematicsMotionDemand.IDemand | null;
  }
}

/** Take the coarser of declared and consumer tolerances without narrowing below declared. */
function relax(declared: number, requested: number = declared): number {
  return Math.max(declared, requested);
}
