import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieHumanEarPlate } from "@automovie/interface";

import type { IHumanEar } from "./IHumanEar";

/**
 * Attach a single drawing to the tragion. Keep the same coordinates for every
 * ring of the shell and hollow so their common vertices remain coincident.
 * Each section slides along the normal without changing its thickness. The
 * head intersection therefore still has one unknown, the distance out.
 */
export function applyHumanEarPlate(
  ear: IHumanEar,
  plate: IAutoMovieHumanEarPlate,
): IHumanEar {
  const [back, up] = ear.middle;
  const [end, rise, out] = ear.edge(0.25);
  const span: number = end - back;
  const width: number = plate.rootWidth / (ear.edge(0.5)[1] - ear.edge(0)[1]);
  const sweep: number = AutoMovieGeometryMath.radians(plate.sweep);
  const droop: number = AutoMovieGeometryMath.radians(plate.droop);
  const horizontal: number = plate.length * AutoMovieGeometryMath.cos(droop);
  const reach: number = horizontal * AutoMovieGeometryMath.cos(sweep);
  const lift: number = -plate.length * AutoMovieGeometryMath.sin(droop) -
    (rise -
    up) * width * plate.taper;
  const offset: number = horizontal * AutoMovieGeometryMath.sin(sweep) - out;
  const place: IHumanEar["place"] = ([x, y, z]) => {
    if (x <= back) return ear.flat([x, y * width, z]);
    const along: number = x - back;
    const t: number = along / span;
    // Both maps are strictly increasing and start at unit slope. The
    // rational compression avoids folding even a very short projection.
    const distance: number = reach >= span
      ? along + (reach - span) * (t <= 1 ? t * t : 2 * t - 1)
      : along / (1 + t * (span / reach - 1));
    const bend: number = t < 1 ? t * t * (3 - 2 * t) : 1;
    const narrow: number = bend * (1 - plate.tipCurvature * (1 - bend));
    const scale: number = (1 - narrow) + plate.taper * narrow;
    return ear.flat([
      back + distance,
      width * (up + (y - up) * scale) + lift * bend,
      z + offset * bend,
    ]);
  };
  return {
    ...ear,
    place,
    head: (x, y, apply = place) => ear.head(x, y, apply),
  };
}
