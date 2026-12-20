import {
  AutoMovieGeometryInterpolationOperations,
  AutoMovieGeometrySolidVector as V,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieSolidSurface } from "@automovie/interface";

import type { IHumanCage } from "./IHumanCage";
import type { IHumanCageVertex } from "./IHumanCageVertex";
import { alignHumanCageRim } from "./alignHumanCageRim";
import { bridgeHumanCage } from "./bridgeHumanCage";

// Like Geometry's rigSurfaceBridge, use chord-length Hermite derivatives.
// The two interior sections sample the cubic at its degree subdivisions.
export function bridgeHumanCageShoulder(
  cage: IHumanCage,
  trunk: IAutoMovieSolidSurface,
  arm: IAutoMovieSolidSurface,
  port: number[],
  first: number[],
): void {
  const end: number[] = alignHumanCageRim(cage, port, first);
  const rows: number[][] = [[], []];
  const basis = rows.map((_, i) => AutoMovieGeometryInterpolationOperations.cubicHermiteBasis((i + 1) / 3, 0));
  for (const [i, id] of port.entries()) {
    const a: IHumanCageVertex = cage.vertices[id]!;
    const b: IHumanCageVertex = cage.vertices[end[i]!]!;
    const wall = trunk.jet(a.station, a.phase);
    const sleeve = arm.jet(b.station, b.phase);
    if (!wall.success || !sleeve.success) throw new RangeError("Missing shoulder derivative");
    const previous: IHumanCageVertex = cage.vertices[port[(port.length + i - 1) % port.length]!]!;
    const next: IHumanCageVertex = cage.vertices[port[(i + 1) % port.length]!]!;
    // Port order advances in phase at its lower edge. Crossing that
    // edge with u x v points into the opening on either side of the body.
    const normal: AutoMovieVector3Tuple = V.cross(wall.value.u, wall.value.v);
    const entry = V.unit(V.cross(V.sub(next.point, previous.point), normal));
    const exit = V.unit(sleeve.value.u);
    if (!entry || !exit) throw new RangeError("Singular shoulder derivative");
    const span: number = V.distance(a.point, b.point);
    for (const [j, row] of rows.entries()) {
      const [h00, h10, h01, h11] = basis[j]!;
      const point: AutoMovieVector3Tuple = V.combine([
        [h00, a.point], [h10 * span, entry], [h01, b.point], [h11 * span, exit],
      ]);
      row.push(cage.vertices.push({ ...(j === 0 ? a : b), point }) - 1);
    }
  }
  let previous: number[] = port;
  for (const row of [...rows, end]) {
    bridgeHumanCage(cage, previous, row, true);
    previous = row;
  }
}
