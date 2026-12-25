import type {
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStaging,
  IAutoMovieStaging,
  IAutoMovieStagingDemand,
  IAutoMovieTolerance,
} from "@automovie/interface";
import { AutoMovieKinematicsMotionDemand } from "@automovie/kinematics";

/**
 * Normalize a data-only `IAutoMovieStagingDemand` into horizon, tolerance
 * relaxation, report toggle and traced kinematics motion demand.
 */
export function resolveDemand(demand?: IAutoMovieStagingDemand): {
  readonly horizon: number;
  readonly report: boolean;
  readonly applyToStaging: (staging: IAutoMovieStaging) => IAutoMovieStaging;
  readonly trace: (
    staging: IAutoMovieResolvedStaging,
    reads: IAutoMovieResolvedReads,
  ) => AutoMovieKinematicsMotionDemand.IDemand | null;
} {
  const horizon: number =
    demand?.horizon !== undefined && Number.isFinite(demand.horizon)
      ? Math.max(0, demand.horizon)
      : Infinity;
  const report: boolean = demand?.report ?? true;

  function applyToStaging(staging: IAutoMovieStaging): IAutoMovieStaging {
    const requested: Partial<IAutoMovieTolerance> | undefined = demand?.tolerance;
    if (requested === undefined) return staging;
    const base: IAutoMovieTolerance = staging.tolerance;
    const distance: number = relax(base.distance, requested.distance);
    const angle: number = relax(base.angle, requested.angle);
    const time: number = relax(base.time, requested.time);
    if (
      distance === base.distance &&
      angle === base.angle &&
      time === base.time
    )
      return staging;
    return { ...staging, tolerance: { distance, angle, time } };
  }

  function trace(
    staging: IAutoMovieResolvedStaging,
    reads: IAutoMovieResolvedReads,
  ): AutoMovieKinematicsMotionDemand.IDemand | null {
    const asked: readonly IAutoMovieStagingDemand.IOutput[] | undefined = demand?.outputs;
    if (asked === undefined) return null;
    const outputs: AutoMovieKinematicsMotionDemand.IOutput[] = [];
    for (const one of asked) {
      const bodyIndex: number = staging.bodies.findIndex(
        ({ id }) => id === one.body,
      );
      if (bodyIndex < 0) continue;
      const body = staging.bodies[bodyIndex]!;
      const links: Int32Array | null = one.links === undefined
        ? null
        : Int32Array.from(
            one.links.flatMap((id) => {
              const index: number = body.rig.links.findIndex(
                (link) => link.id === id,
              );
              return index >= 0 ? [index] : [];
            }),
          );
      const channels: Int32Array | null = one.channels === undefined
        ? null
        : Int32Array.from(
            one.channels.flatMap((name) =>
              body.rig.coordinates.flatMap((coord, index) => {
                const label: string = coord.axis === null ? coord.of : `${coord.of}.${coord.axis}`;
                return coord.of === name || label === name ? [index] : [];
              }),
            ),
          );
      outputs.push({
        body: bodyIndex,
        links,
        channels,
        from: body.from,
        to: body.to,
      });
    }
    return AutoMovieKinematicsMotionDemand.trace({ staging, reads, outputs }).value;
  }

  return { horizon, report, applyToStaging, trace };
}

/** Take the coarser of declared and consumer tolerances without narrowing below declared. */
function relax(declared: number, requested: number | undefined): number {
  if (requested === undefined || !(requested > 0) || !Number.isFinite(requested))
    return declared;
  return Math.max(declared, requested);
}
