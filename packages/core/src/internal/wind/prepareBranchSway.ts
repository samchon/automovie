import type { IAutoMovieResult, IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieCoreVector3 as Vector } from "../../math/algebra/AutoMovieCoreVector3";
import type { AutoMovieCoreWind } from "../../physics/dynamics/AutoMovieCoreWind";
import { powBinary64 } from "../binary64/binary64Operations";
import type { IKernelRefusal } from "../motion-validation/IKernelRefusal";
import { refuseKernel } from "../motion-validation/refuseKernel";
import { AIR_DENSITY } from "../physical-air/AIR_DENSITY";
import type { IPreparedWindField } from "./IPreparedWindField";
import type { IWindSpectrum } from "./IWindSpectrum";
import { taperedTipCompliance } from "./taperedTipCompliance";
import { windSpectrum } from "./windSpectrum";

/**
 * Bind the beam geometry and the wind response before sampling.
 *
 * The tapered cantilever and damped mode follow Habel, Kusternig and Wimmer
 * (2009), sections 4.1, 4.2 and 5.2.
 */
export function prepareBranchSway(
  branch: AutoMovieCoreWind.IBranch,
  field: IPreparedWindField,
):
  | IAutoMovieResult.ISuccess<AutoMovieCoreWind.ISway, never>
  | IKernelRefusal<"branch"> {
  const { length, radius, tip, stiffness, density, leaves, damping } = branch;
  const directionLength: number = Vector.length(branch.direction);
  for (const [name, value, unit] of [
    ["length", length, "m"],
    ["radius", radius, "m"],
    ["tip", tip, "m"],
    ["stiffness", stiffness, "Pa"],
    ["density", density, "kg/m³"],
    ["direction", directionLength, "1"],
  ] as const)
    if (value <= 0)
      return refuseKernel(
        "branch", `branch.${name}`, value, "Use a positive value.", { unit, minimum: 0 },
      );
  if (leaves < 0)
    return refuseKernel(
      "branch", "branch.leaves", leaves, "Use a nonnegative leaf area.",
      { unit: "m²", minimum: 0 },
    );
  if (damping <= 0 || damping >= 1)
    return refuseKernel(
      "branch", "branch.damping", damping, "Use a damping ratio strictly between 0 and 1.",
      { unit: "1", minimum: 0, maximum: 1 },
    );

  const direction: IAutoMovieVector3 = Vector.normalize(branch.direction);
  const midpoint: IAutoMovieVector3 = Vector.addScaled(
    branch.base,
    direction,
    length / 2,
  );
  const fallback: IAutoMovieVector3 = Vector.normalize(
    Vector.cross(
      direction,
      Math.abs(direction.x) < 0.9 ? { x: 1, y: 0, z: 0 } : { x: 0, y: 1, z: 0 },
    ),
  );
  const taper: number = tip / radius;
  const rigidity: number = stiffness * Math.PI * powBinary64(radius, 4) / 4;
  const tipShape: number = taperedTipCompliance(taper);
  // Use unit-coefficient transverse drag across the mean projected bark area
  // and distribute the declared leaf area over the same span.
  const drag: number = 0.5 * AIR_DENSITY * (radius + tip + leaves / length);
  const loadToSlope: number = drag * powBinary64(length, 3) / (6 * rigidity);
  const loadToTip: number = drag * powBinary64(length, 4) * tipShape /
    (2 *
    rigidity);

  const bend = (
    across: IAutoMovieVector3,
    pressure: number,
    axis: IAutoMovieVector3,
  ): AutoMovieCoreWind.IBend => {
    if (pressure === 0)
      return { tip: { x: 0, y: 0, z: 0 }, angle: () => 0, axis: { ...axis } };
    const slopeScale: number = pressure * loadToSlope;
    const slope = (ratio: number): number => {
      const remaining: number = 1 - ratio;
      const localRadius: number = remaining + taper * ratio;
      const u: number = remaining / localRadius;
      return slopeScale * (ratio / localRadius) * (1 + u + u * u);
    };
    const slopeAtTip: number = slopeScale / taper;
    const stretch: number = Math.hypot(1, slopeAtTip);
    const displacement: number = pressure * loadToTip / stretch;
    // Habel et al., section 4.2, using (stretch - 1) / slope =
    // slope / (stretch + 1) at small deflections.
    return {
      tip: Vector.addScaled(
        Vector.scale(across, displacement),
        direction,
        -displacement * (slopeAtTip / (stretch + 1)),
      ),
      angle: (ratio) => Math.atan(slope(Math.min(1, Math.max(0, ratio)))) * 180 / Math.PI,
      axis: { ...axis },
    };
  };
  const bounded = (
    read: (t: number) => AutoMovieCoreWind.IBend,
    pressure: number,
  ): IAutoMovieResult.ISuccess<AutoMovieCoreWind.ISway, never> => ({
    success: true,
    // The tip's slope at this pressure, which no second exceeds.
    value: Object.assign(read, {
      peak: pressure === 0
        ? 0
        : Math.atan(pressure * loadToSlope / taper) * 180 / Math.PI,
    }),
  });
  const transverse = (wind: IAutoMovieVector3): IAutoMovieVector3 =>
    Vector.addScaled(wind, direction, -Vector.dot(wind, direction));
  const spectrum: IWindSpectrum | undefined = field[windSpectrum]?.(midpoint);
  if (spectrum === undefined) {
    return bounded((t) => {
      const across: IAutoMovieVector3 = transverse(field.at(midpoint, t));
      const speed: number = Vector.length(across);
      const lateral: IAutoMovieVector3 = Vector.normalize(across);
      return bend(
        lateral,
        speed * speed,
        speed === 0
          ? fallback
          : Vector.normalize(Vector.cross(direction, lateral)),
      );
    }, field.peak * field.peak);
  }
  const across: IAutoMovieVector3 = transverse(spectrum.mean);
  const speed: number = Vector.length(across);
  const mean: number = speed * speed;
  const lateral: IAutoMovieVector3 = Vector.normalize(across);
  const axis: IAutoMovieVector3 =
    speed === 0 ? fallback : Vector.normalize(Vector.cross(direction, lateral));
  if (speed === 0 || spectrum.harmonics.length === 0) {
    const steady: AutoMovieCoreWind.IBend = bend(lateral, mean, axis);
    return bounded(() => ({
      ...steady,
      tip: { ...steady.tip },
      axis: { ...steady.axis },
    }), mean);
  }
  // One lumped mode, using the tapered beam's tip stiffness under a point load
  // and the frustum mass in Habel et al., equation 16.
  const mass: number = density * Math.PI * length * (radius * radius +
    radius * tip +
    tip * tip) /
    3;
  const omega: number = Math.sqrt(
    (3 * rigidity * taper) / (mass * powBinary64(length, 3)),
  );
  const modes: IWindSpectrum["harmonics"][number][] = spectrum.harmonics.map((
    { amplitude, rate, phase },
  ) => {
    const relative: number = rate / omega;
    const inPhase: number = 1 - relative * relative;
    const outOfPhase: number = 2 * damping * relative;
    return {
      // Linearize squared flow speed about its transverse mean.
      amplitude: (2 * mean * amplitude) / Math.hypot(inPhase, outOfPhase),
      rate,
      phase: phase + Math.atan2(outOfPhase, inPhase),
    };
  });
  return bounded((t) => {
    let pressure: number = mean;
    for (const mode of modes)
      pressure += mode.amplitude * Math.cos(mode.phase - mode.rate * t);
    return bend(lateral, pressure, axis);
  }, modes.reduce(
    (sum, { amplitude }): number => sum + Math.abs(amplitude),
    mean,
  ));
}
