import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanEyelid,
} from "@automovie/interface";

import { humanEyeGlobeDerive } from "../eye-globe/humanEyeGlobeDerive";
import { humanEyeGlobeDimensions } from "../eye-globe/humanEyeGlobeDimensions";
import { humanEyelidRule } from "./humanEyelidRule";

/**
 * Inner lining behind the contact ring in the head's original frame, mm.
 * The pole is shared. The angular origin is the opening centre: for a
 * narrow fissure the pupil may lie outside its projection.
 */
export function appendHumanOrbitalPocket(
  lid: IAutoMovieHumanEyelid.IColumns,
  centre: AutoMovieVector3Tuple,
  columns: AutoMovieVector3Tuple[][],
  steps: number,
): AutoMovieVector3Tuple {
  const eye = humanEyeGlobeDerive();
  const lateral: number = humanEyeGlobeDimensions.radial;
  const cornea: number = humanEyeGlobeDimensions.cornealRadius;
  const delta = V.sub(centre, lid.globe.centre);
  const distance: number = V.dot(delta, delta);
  const gap: number = humanEyelidRule.gap;
  const rise: number = humanEyelidRule.clearance - gap;

  // Intersect a unit ray from the opening centre with the scleral
  // ellipsoid and the corneal sphere. Both contain this origin.
  function prepareExit(shift: number, axial: number, radial: number) {
    const lateralScale: number = 1 / radial ** 2;
    const axialScale: number = 1 / axial ** 2;
    const bend: number = axialScale - lateralScale;
    const origin: number = shift * axialScale;
    const c: number = shift ** 2 * axialScale + distance * lateralScale - 1;
    if (c >= 0) throw new Error("Orbital centre is outside the globe support");
    return (forward: number, projected: number): number => {
      const a: number = lateralScale + bend * forward ** 2;
      const b: number = projected * lateralScale - origin * forward;
      return (Math.sqrt(b ** 2 - a * c) - b) / a;
    };
  }
  const scleralExit = prepareExit(0, eye.axial, lateral);
  const cornealExit = prepareExit(eye.cornealCentre, cornea, cornea);
  function support(ray: AutoMovieVector3Tuple): number {
    const projected: number = V.dot(delta, ray);
    return Math.max(
      scleralExit(ray[0], projected),
      cornealExit(ray[0], projected),
    );
  }

  const stations = Array.from({ length: steps - 2 }, (_, i) => {
    // Concentrate chords near the small tear gap. The transition toward
    // the clear posterior shell is a geometric approximation of the sac.
    const t: number = ((i + 2) / steps) ** 2;
    return { t, clearance: gap + rise * Math.sin(Math.PI * t / 2) };
  });
  for (const [i, column] of columns.entries()) {
    const p = lid.columns[i]!.contact;
    const offset = V.sub(p, centre);
    const length: number = V.norm(offset);
    const projected: number = Math.hypot(offset[1], offset[2]);
    if (!(projected > 0)) throw new Error("Lid touches its own angular origin");
    const initial: number = Math.atan2(projected, offset[0]);
    // Turn directly behind the contact without narrowing the fissure or
    // spending the whole gap needed by the first polygon chord.
    column.push([p[0] - gap / 2, p[1], p[2]]);
    for (const { t, clearance } of stations) {
      const angle: number = initial + (Math.PI - initial) * t;
      const scale: number = Math.sin(angle) / projected;
      const ray: AutoMovieVector3Tuple = [
        Math.cos(angle),
        scale * offset[1],
        scale * offset[2],
      ];
      const radius: number = Math.max(
        support(ray) + clearance,
        length * (1 - t),
      );
      column.push(V.add(centre, V.scale(ray, radius)));
    }
  }
  return [
    centre[0] - support([-1, 0, 0]) - humanEyelidRule.clearance,
    centre[1],
    centre[2],
  ];
}
