import {
  AutoMovieGeometryInterpolationOperations,
  AutoMovieGeometrySolidVector as V,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieSolidSurface,
  IAutoMovieViewPart,
} from "@automovie/interface";

import type { IHumanCage } from "./IHumanCage";
import type { IHumanCageVertex } from "./IHumanCageVertex";
import { alignHumanCageRim } from "./alignHumanCageRim";
import { bridgeHumanCage } from "./bridgeHumanCage";

// Like Geometry's rigSurfaceBridge, use chord-length Hermite derivatives.
// Use the middle of a thumb web or the two third points of a shoulder.
export function bridgeHumanCageBranch(
  cage: IHumanCage,
  host: IAutoMovieSolidSurface,
  branch: IAutoMovieSolidSurface,
  port: number[],
  first: number[],
  joint: "shoulder" | "thumb",
  hostPart?: IAutoMovieViewPart,
): void {
  const end: number[] = alignHumanCageRim(cage, port, first);
  const rows: number[][] = joint === "thumb" ? [[]] : [[], []];
  const basis = rows.map((_, i) => AutoMovieGeometryInterpolationOperations.cubicHermiteBasis((i + 1) / (rows.length + 1), 0));
  let minPortY: number = Infinity;
  if (joint === "shoulder")
    for (const id of port) {
      const y: number = cage.vertices[id]!.point[1];
      if (y < minPortY) minPortY = y;
    }
  const hostStart: number = hostPart?.stations[0] ?? Infinity;
  const hostEnd: number = hostPart?.stations.at(-1) ?? -Infinity;
  for (const [i, id] of port.entries()) {
    const a: IHumanCageVertex = cage.vertices[id]!;
    const b: IHumanCageVertex = cage.vertices[end[i]!]!;
    const wall = host.jet(a.station, a.phase);
    const sleeve = branch.jet(b.station, b.phase);
    if (!wall.success || !sleeve.success) throw new RangeError(`Missing ${joint} derivative`);
    const previous: IHumanCageVertex = cage.vertices[port[(port.length + i - 1) % port.length]!]!;
    const next: IHumanCageVertex = cage.vertices[port[(i + 1) % port.length]!]!;
    // Port order advances in phase at its lower edge. Crossing that
    // edge with u x v points into the opening on either side of the body.
    const normal: AutoMovieVector3Tuple = V.cross(wall.value.u, wall.value.v);
    const entry = V.unit(V.cross(V.sub(next.point, previous.point), normal));
    const exit = V.unit(sleeve.value.u);
    if (!entry || !exit) throw new RangeError(`Singular ${joint} derivative`);
    const span: number = V.distance(a.point, b.point);
    for (const [j, row] of rows.entries()) {
      const [h00, h10, h01, h11] = basis[j]!;
      const point: AutoMovieVector3Tuple = V.combine([
        [h00, a.point], [h10 * span, entry], [h01, b.point], [h11 * span, exit],
      ]);
      // On broad-chested bodies (e.g. m1), the lateral chest wall below the
      // axilla port bulges outside the port rim; keep descending shoulder
      // bridge rows clear of the trunk wall so they do not dive inside trunk.
      if (
        joint === "shoulder" &&
        hostPart !== undefined &&
        point[1] < minPortY &&
        point[1] >= hostStart &&
        point[1] <= hostEnd
      ) {
        const origin: AutoMovieVector3Tuple = hostPart.axis.at(point[1]).origin;
        const dx: number = point[0] - origin[0];
        const dz: number = point[2] - origin[2];
        const rPoint: number = Math.hypot(dx, dz);
        const phase: number = Math.atan2(dz, dx);
        const sample = host.point ? host.point(point[1], phase) : host.jet(point[1], phase);
        if (sample.success && rPoint > 0) {
          const hp: AutoMovieVector3Tuple = "p" in sample.value ? sample.value.p : sample.value;
          const rHost: number = Math.hypot(hp[0] - origin[0], hp[2] - origin[2]);
          const minRadius: number = rHost + 3;
          if (rPoint < minRadius) {
            const scale: number = minRadius / rPoint;
            point[0] = origin[0] + dx * scale;
            point[2] = origin[2] + dz * scale;
          }
        }
      }
      row.push(cage.vertices.push({ ...(j === 0 ? a : b), point }) - 1);
    }
  }
  let previous: number[] = port;
  for (const row of [...rows, end]) {
    bridgeHumanCage(cage, previous, row, true);
    previous = row;
  }
}
