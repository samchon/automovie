import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieFilmFindingKind,
  IAutoMovieCompilerFinding,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import { filmFinding } from "../diagnostics/filmFinding";

/**
 * Check a sampled camera path against backdrops stating a minimum viewing
 * distance, reporting every interval where the camera comes nearer and the
 * closest distance reached.
 *
 * Moves neither backdrops nor cameras. Performs zero distance evaluations when
 * no backdrops declare a viewing distance.
 */
export function checkShotBackdropDistance(
  props: checkShotBackdropDistance.IProps,
): checkShotBackdropDistance.IResult {
  const { backdrops, samples, onDistanceEvaluated } = props;
  if (backdrops.length === 0 || samples.length === 0) {
    return {
      ok: true,
      breaches: [],
      findings: [],
      distanceEvaluations: 0,
    };
  }

  const breaches: checkShotBackdropDistance.IBreach[] = [];
  const findings: IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>[] = [];
  let distanceEvaluations: number = 0;

  for (const backdrop of backdrops) {
    const limit: number = backdrop.minimumViewingDistance;
    if (limit <= 0) continue;

    const distances: number[] = [];
    for (const sample of samples) {
      ++distanceEvaluations;
      onDistanceEvaluated?.(backdrop.id, sample.time);
      distances.push(pointToBoundsDistance(sample.position, backdrop.bounds));
    }

    let openStart: number | null = null;
    let openMin: number = Infinity;

    for (let i: number = 0; i < samples.length; ++i) {
      const d: number = distances[i]!;
      const t: number = samples[i]!.time;
      const below: boolean = d < limit;

      if (below) {
        if (openStart === null) {
          if (i > 0) {
            const prevD: number = distances[i - 1]!;
            const prevT: number = samples[i - 1]!.time;
            const span: number = prevD - d;
            const alpha: number =
              span > 0 ? clamp01((prevD - limit) / span) : 0;
            openStart = prevT + alpha * (t - prevT);
          } else {
            openStart = t;
          }
          openMin = d;
        } else if (d < openMin) {
          openMin = d;
        }
      } else if (openStart !== null) {
        const prevD: number = distances[i - 1]!;
        const prevT: number = samples[i - 1]!.time;
        const span: number = d - prevD;
        const alpha: number = span > 0 ? clamp01((limit - prevD) / span) : 0;
        const end: number = prevT + alpha * (t - prevT);
        pushBreach(breaches, findings, backdrop.id, openStart, end, openMin, limit);
        openStart = null;
        openMin = Infinity;
      }
    }

    if (openStart !== null) {
      const lastTime: number = samples[samples.length - 1]!.time;
      pushBreach(
        breaches,
        findings,
        backdrop.id,
        openStart,
        lastTime,
        openMin,
        limit,
      );
    }
  }

  return {
    ok: breaches.length === 0,
    breaches,
    findings,
    distanceEvaluations,
  };
}

export namespace checkShotBackdropDistance {
  /** One backdrop with world bounds and minimum allowed viewing distance. */
  export interface IBackdrop {
    readonly id: string;
    readonly bounds: IAutoMovieWorldBounds;
    readonly minimumViewingDistance: number;
  }

  /** One camera position sample at a shot or film second. */
  export interface ICameraPathSample {
    readonly time: number;
    readonly position: IAutoMovieVector3;
  }

  /** Inputs to backdrop minimum viewing distance verification. */
  export interface IProps {
    readonly backdrops: readonly IBackdrop[];
    readonly samples: readonly ICameraPathSample[];
    readonly onDistanceEvaluated?: (backdropId: string, time: number) => void;
  }

  /** One interval during which the camera came closer than allowed. */
  export interface IBreach {
    readonly backdropId: string;
    readonly start: number;
    readonly end: number;
    readonly minimumDistance: number;
    readonly minimumViewingDistance: number;
  }

  /** Summary of backdrop distance checks with ordered findings. */
  export interface IResult {
    readonly ok: boolean;
    readonly breaches: readonly IBreach[];
    readonly findings: readonly IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>[];
    readonly distanceEvaluations: number;
  }
}

function pushBreach(
  breaches: checkShotBackdropDistance.IBreach[],
  findings: IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>[],
  backdropId: string,
  start: number,
  end: number,
  minimumDistance: number,
  minimumViewingDistance: number,
): void {
  breaches.push({
    backdropId,
    start,
    end,
    minimumDistance,
    minimumViewingDistance,
  });
  findings.push(
    filmFinding(
      "film.inspect",
      "framing",
      ["environment", backdropId, "minimumViewingDistance"],
      { start, end, minimumDistance },
      `At least ${minimumViewingDistance} m from backdrop "${backdropId}"`,
      `The camera comes within ${minimumDistance} m of backdrop "${backdropId}" during [${start} s, ${end} s], below the minimum viewing distance of ${minimumViewingDistance} m.`,
      "Keep the camera path outside the backdrop's minimum viewing distance.",
    ),
  );
}

function pointToBoundsDistance(
  point: IAutoMovieVector3,
  bounds: IAutoMovieWorldBounds,
): number {
  const dx: number =
    point.x < bounds.min.x
      ? bounds.min.x - point.x
      : point.x > bounds.max.x
        ? point.x - bounds.max.x
        : 0;
  const dy: number =
    point.y < bounds.min.y
      ? bounds.min.y - point.y
      : point.y > bounds.max.y
        ? point.y - bounds.max.y
        : 0;
  const dz: number =
    point.z < bounds.min.z
      ? bounds.min.z - point.z
      : point.z > bounds.max.z
        ? point.z - bounds.max.z
        : 0;
  return AutoMovieGeometryMath.hypot(dx, dy, dz);
}

function clamp01(value: number): number {
  if (value < 0) return 0;
  if (value > 1) return 1;
  return value;
}
