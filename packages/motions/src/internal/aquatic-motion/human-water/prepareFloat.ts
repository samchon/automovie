import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreGravity,
  AutoMovieCoreMath,
  AutoMovieCoreMotionHydrodynamics,
} from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanWater,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { ZERO } from "../../reference-frames/ZERO";
import type { ISegment } from "./ISegment";
import { prepareSegments } from "./prepareSegments";

/** Bind the body and read the highest still placement that supports it. */
export function prepareFloat(
  body: IAutoMovieMotionHumanBody,
  water: IAutoMovieMotionHumanWater,
): (bones: IAutoMovieResolvedBones) => IFloatResult {
  const weight: number = body.profile.mass * AutoMovieCoreGravity.STANDARD;
  const surface: number = water.surface;
  const density: number = water.density ??
    AutoMovieCoreMotionHydrodynamics.WATER;
  const segments: readonly ISegment[] = prepareSegments(body, {
    surface: 0,
    density,
  });
  // Each segment is an equal-volume sphere (`AutoMovieCoreMotionHydrodynamics`
  // `prepareResolve`, `EQUIVALENT_SPHERE_RADIUS = cbrt(3 / (4π))`). Its
  // radius is cbrt(3 * volume / (4π)), below the side cbrt(volume) of an
  // equal-volume cube, so the cube side bounds its immersion reach. JoltPhysics
  // 7f019b736a52c6ab2585583d588308cd50615292,
  // Jolt/Physics/Collision/Shape/SphereShape.cpp, SphereShape::GetSubmergedVolume
  // gives the total volume (4π/3) r³ and its cap boundaries; Body.cpp,
  // Body::ApplyBuoyancyImpulse gives buoyant force density · submerged volume · g.
  const reaches: readonly number[] = segments.map((segment: ISegment): number =>
    Math.cbrt(segment.volume),
  );
  return (bones: IAutoMovieResolvedBones): IFloatResult => {
    const heights: readonly number[] = segments.map(
      (segment: ISegment): number => segment.centreAt(bones).y - surface,
    );
    let low: number = Infinity;
    let high: number = -Infinity;
    for (const [i, height] of heights.entries()) {
      const reach: number = reaches[i]!;
      low = Math.min(low, -height - reach);
      high = Math.max(high, -height + reach);
    }
    const supportsWeight: (offset: number) => boolean = (
      offset: number,
    ): boolean => {
      let lift: number = 0;
      for (const [i, segment] of segments.entries())
        lift += segment.resolve({
          centre: { x: 0, y: heights[i]! + offset, z: 0 },
          velocity: ZERO,
        }).buoyancy.y;
      return lift >= weight;
    };
    if (!supportsWeight(low))
      return refuseHumanMotion({
        kind: "base",
        axis: "water.density",
        value: density,
        reason: `the fully submerged profile cannot displace its ${body.profile.mass} kg at this density`,
        fix: "use a buoyant profile or a medium that can support it",
      });
    const value: number = AutoMovieCoreMath.bracketedBisection(
      supportsWeight,
      low,
      high,
      AutoMovieCoreFilmTolerance.REFINEMENT,
      "lower",
    );
    return { success: true, value };
  };
}

type IFloatResult = IAutoMovieResult<number, IAutoMovieMotionError, null>;
