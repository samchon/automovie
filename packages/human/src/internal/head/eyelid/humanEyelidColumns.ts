import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanEyeSeat,
  IAutoMovieHumanEyelid,
  IAutoMovieHumanLoftAperture,
} from "@automovie/interface";

import { humanEyeGlobeDimensions } from "../eye-globe/humanEyeGlobeDimensions";
import { evaluateHumanEyelid } from "./evaluateHumanEyelid";
import { humanEyelidRule } from "./humanEyelidRule";

/** Preserve landmarks and bound each contact's outer attachment in projection. */
export function humanEyelidColumns(
  aperture: IAutoMovieHumanLoftAperture,
  eye: IAutoMovieHumanEyeSeat,
  multiple: number = 1,
  samples?: number,
): IAutoMovieHumanEyelid.IColumns {
  const lid = evaluateHumanEyelid(aperture, eye, true, multiple, samples);
  const radius: number = humanEyeGlobeDimensions.radial +
    humanEyelidRule.clearance;
  const squared: number = radius ** 2;
  const offsets: AutoMovieVector3Tuple[] = [];
  const directions: AutoMovieVector3Tuple[] = [];
  const reaches: number[] = lid.columns.map((
    sample: IAutoMovieHumanEyelid.ISample,
  ): number => {
    // The unit outward normal is in the frontal plane. Solve the far exit
    // of |p + t n|² = radius². Rays from the pupil fold when the pupil
    // lies outside a narrow opening, so follow the margin normal instead.
    const delta = V.sub(sample.contact, lid.globe.centre);
    const projected = V.sub(delta, V.scale(lid.globe.forward, V.dot(delta, lid.globe.forward)));
    offsets.push(projected);
    const along: number = V.dot(projected, sample.outward);
    const discriminant: number = squared - sample.rho ** 2 + along ** 2;
    const reach: number = discriminant < 0 ? humanEyelidRule.band
      : Math.max(humanEyelidRule.band, Math.sqrt(discriminant) - along);
    const point = V.add(projected, V.scale(sample.outward, reach));
    directions.push(V.scale(point, 1 / V.norm(point)));
    return reach;
  });

  // Chords joining two points on a circle pass through its interior.
  // Put both ends strictly outside the closed projected disc behind a shared
  // tangent support at their angular bisector (1e-9 mm margin prevents
  // float64 world-coordinate subtraction from dropping a posterior-equator
  // chord to |off| <= radius where span >= 0). Taking the larger incident
  // reach preserves both supports.
  for (let i: number = 0; i < directions.length; i++) {
    const j: number = (i + 1) % directions.length;
    const normal = V.add(directions[i]!, directions[j]!);
    const support: number = (radius + 1e-9) * V.norm(normal);
    for (const k of [i, j]) {
      const slope: number = V.dot(normal, lid.columns[k]!.outward);
      if (slope <= 0)
        throw new Error(`Lid ${aperture.name} turns away from its orbital support`);
      const required: number = (support - V.dot(normal, offsets[k]!)) / slope;
      reaches[k] = Math.max(reaches[k]!, required);
    }
  }
  return { ...lid, reaches };
}
