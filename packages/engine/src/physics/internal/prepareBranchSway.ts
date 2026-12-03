import type {
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineVector3 as Vector } from "../../math/AutoMovieEngineVector3";
import type { IAutoMovieEngineRefusal } from "../../motion/IAutoMovieEngineRefusal";
import { refuseKernel } from "../../motion/internal/refuseKernel";
import { AutoMovieEngineAir } from "../AutoMovieEngineAir";
import type { AutoMovieEngineWind } from "../AutoMovieEngineWind";

/** A cosine term with phase decreasing at the stated rate, radians per second. */
interface IHarmonic {
  amplitude: number;
  rate: number;
  phase: number;
}

/** The mean and relative velocity harmonics at a fixed point. */
interface ISpectrum {
  mean: IAutoMovieVector3;
  harmonics: readonly IHarmonic[];
}

/** Bind the beam geometry and the wind response before sampling. */
export function prepareBranchSway(
  branch: AutoMovieEngineWind.IBranch,
  field: prepareBranchSway.IPreparedWindField,
):
  | IAutoMovieMotionPreparationSuccess<(t: number) => AutoMovieEngineWind.IBend>
  | IAutoMovieEngineRefusal<"branch"> {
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
  const rigidity: number = stiffness * Math.PI * radius ** 4 / 4;
  const tipShape: number = taperedTipCompliance(taper);
  // Use unit-coefficient transverse drag across the mean projected bark area
  // and distribute the declared leaf area over the same span.
  const drag: number = 0.5 * AutoMovieEngineAir.DENSITY * (radius + tip + leaves / length);
  const loadToSlope: number = drag * length ** 3 / (6 * rigidity);
  const loadToTip: number = drag * length ** 4 * tipShape / (2 * rigidity);

  const bend = (
    across: IAutoMovieVector3,
    pressure: number,
    axis: IAutoMovieVector3,
  ): AutoMovieEngineWind.IBend => {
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
  const transverse = (wind: IAutoMovieVector3): IAutoMovieVector3 =>
    Vector.addScaled(wind, direction, -Vector.dot(wind, direction));
  const spectrum: ISpectrum | undefined = field[prepareBranchSway.windSpectrum]?.(
    midpoint,
  );
  if (spectrum === undefined) {
    return {
      success: true,
      value: (t) => {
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
      },
    };
  }
  const across: IAutoMovieVector3 = transverse(spectrum.mean);
  const speed: number = Vector.length(across);
  const mean: number = speed * speed;
  const lateral: IAutoMovieVector3 = Vector.normalize(across);
  const axis: IAutoMovieVector3 =
    speed === 0 ? fallback : Vector.normalize(Vector.cross(direction, lateral));
  if (speed === 0 || spectrum.harmonics.length === 0) {
    const steady: AutoMovieEngineWind.IBend = bend(lateral, mean, axis);
    return {
      success: true,
      value: () => ({
        ...steady,
        tip: { ...steady.tip },
        axis: { ...steady.axis },
      }),
    };
  }
  // One lumped mode, using the tapered beam's tip stiffness under a point load
  // and the frustum mass in Habel et al., equation 16.
  const mass: number = density * Math.PI * length * (radius * radius + radius * tip + tip * tip) / 3;
  const omega: number = Math.sqrt(
    (3 * rigidity * taper) / (mass * length ** 3),
  );
  const modes: IHarmonic[] = spectrum.harmonics.map(({ amplitude, rate, phase }) => {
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
  return {
    success: true,
    value: (t) => {
      let pressure: number = mean;
      for (const mode of modes)
        pressure += mode.amplitude * Math.cos(mode.phase - mode.rate * t);
      return bend(lateral, pressure, axis);
    },
  };
}

export namespace prepareBranchSway {
  /** A private spectral reader on fields made by the wind owner. */
  export const windSpectrum: unique symbol = Symbol("windSpectrum");

  /** A public velocity field with optional prepared spectral data. */
  export interface IPreparedWindField extends AutoMovieEngineWind.IField {
    [prepareBranchSway.windSpectrum]?: (point: IAutoMovieVector3) => ISpectrum;
  }
}

/** Integrate the free-tip displacement factor for a uniformly loaded cone. */
function taperedTipCompliance(taper: number): number {
  // With q = 1 - taper and the change of variable in the slope integral,
  // compliance is the integral of u³ / (1 - q u) from 0 to 1.
  const q: number = 1 - taper;
  if (Math.abs(q) <= 0.25) {
    // Evaluate the logarithm's tail directly near the cylindrical limit.
    let sum: number = 0;
    for (let n: number = 27; n >= 4; --n) sum = 1 / n + q * sum;
    return sum;
  }
  return (-Math.log(taper) - q * (1 + q * (0.5 + q / 3))) / q ** 4;
}
