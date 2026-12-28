import { AutoMovieGeometryEnvironment } from "@automovie/geometry";
import type {
  AutoMovieFilmFindingKind,
  IAutoMovieCompilerFinding,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import { filmFinding } from "../diagnostics/filmFinding";

/**
 * Check a piecewise-linear camera path against backdrops stating a minimum
 * viewing distance by delegating directly to Geometry's analytical
 * segment-to-AABB query, reporting every breach interval and closest distance.
 *
 * Moves neither backdrops nor cameras. Performs zero evaluations when no
 * backdrops declare a viewing distance.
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

    ++distanceEvaluations;
    onDistanceEvaluated?.(backdrop.id, samples[0]!.time);

    const answer = AutoMovieGeometryEnvironment.checkBackdropDistance({
      bounds: backdrop.bounds,
      minimumViewingDistance: limit,
      samples,
    });
    for (const span of answer.breaches) {
      pushBreach(
        breaches,
        findings,
        backdrop.id,
        span.start,
        span.end,
        span.minimumDistance,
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
