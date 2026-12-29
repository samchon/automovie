import type {
  AutoMovieVector2Tuple,
  IAutoMovieGeometryError,
  IAutoMovieMeshTarget,
  IAutoMovieOrientedPlane,
  IAutoMovieResult,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { triangulatePlanarGraph } from "../planar-triangulation/triangulatePlanarGraph";
import type { ISweepPlace } from "../sweep-form/ISweepPlace";
import type { ISweepRow } from "../sweep-form/ISweepRow";
import { divideSweepRows } from "../sweep-form/divideSweepRows";
import { add, dot, scale, subtract } from "../vectors/vector3";
import type { ISectionForm } from "./ISectionForm";

/**
 * Draw the walls of a form and close every end in its section plane.
 *
 * The rings of a wall stand where the deviation asks for them. A wall that ends in one
 * place closes there. The other rings of a plane bound its face together, so a channel
 * opens the end that it reaches and a pocket has a floor.
 */
export function meshSections(
  form: ISectionForm,
  deviation: number,
): IAutoMovieResult<Pick<IAutoMovieMeshTarget, "positions" | "indices">, IAutoMovieGeometryError, null> {
  const positions: number[] = [];
  const indices: number[] = [];
  const rims: Map<number, IRim> = new Map();
  const place = (
    at: number,
    outline: readonly IAutoMovieVector2[],
  ): ISweepPlace => {
    const frame: IAutoMovieOrientedPlane = form.frame(at);
    return {
      frame,
      loops: [outline],
      lift: ({ x, y }) =>
        add(frame.origin, add(scale(frame.x, x), scale(frame.y, y))),
    };
  };
  const write = (point: IAutoMovieVector3): number => {
    positions.push(point.x, point.y, point.z);
    return positions.length / 3 - 1;
  };

  for (const wall of form.walls) {
    const rows: ISweepRow[] = divideSweepRows(
      {
        round: form.round,
        marks: wall.marks,
        place: (at) => place(at, wall.outline(at)),
      },
      deviation,
    );
    const [first, second] = [rows[0]!.place.frame, rows[1]!.place.frame];
    const advance: number = dot(
      subtract(second.origin, first.origin),
      first.normal,
    );
    // Whether a triangle faces outwards that runs round the outline first and then to the next station.
    const forward: boolean = ((advance >
      0) !==
      wall.hole) ===
      (wall.turn ===
      1);
    let before: number[] = [];
    for (const [r, { at, place: { loops: [outline] }, loops: [points] }] of rows.entries()) {
      const [start] = outline!;
      const closed: boolean = outline!.every(
        ({ x, y }) => x === start!.x && y === start!.y,
      );
      const tip: number = closed ? write(points![0]!) : 0;
      const ring: number[] = points!.map((point) =>
        closed ? tip : write(point),
      );
      const last: boolean = r === rows.length - 1;
      if (!closed && (r === 0 || last)) {
        let rim: IRim | undefined = rims.get(at);
        if (!rim) rims.set(at, (rim = { points: [], vertices: [], edges: [] }));
        const base: number = rim.points.length;
        for (const [j, { x, y }] of outline!.entries()) {
          const next: number = base + (j + 1) % ring.length;
          rim.points.push([x, y]);
          rim.vertices.push(ring[j]!);
          rim.edges.push(
            last === forward ? [base + j, next] : [next, base + j],
          );
        }
      }
      if (r > 0)
        for (let j: number = 0; j < ring.length; ++j) {
          const k: number = (j + 1) % ring.length;
          const [a, b, c, d] = [before[j]!, before[k]!, ring[j]!, ring[k]!];
          if (a !== b && b !== c && a !== c) {
            if (forward) indices.push(a, b, c);
            else indices.push(a, c, b);
          }
          if (b !== d && d !== c && b !== c) {
            if (forward) indices.push(b, d, c);
            else indices.push(b, c, d);
          }
        }
      before = ring;
    }
  }

  for (const [station, { points, vertices, edges }] of rims) {
    const area: number = edges.reduce((sum, [from, to]) =>
      sum + points[from]![0] * points[to]![1] - points[from]![1] * points[to]![0], 0);
    const cut = triangulatePlanarGraph(points, edges);
    if (area === 0 || cut.crossing)
      return refuseGeometry("surface", cut.crossing
        ? `the outlines at station ${station} cross` : `the outlines at station ${station} enclose no area`, {
        path: "$input.loops",
        value: station,
        expected: "Outlines that lie beside or within one another",
        fix: `Part the outlines at station ${station}.`,
      });
    // The end has its own vertices, so that it meets the walls in an edge.
    const base: number = positions.length / 3;
    for (const vertex of vertices)
      positions.push(...positions.slice(3 * vertex, 3 * vertex + 3));
    for (const [a, b, c] of cut.triangles)
      indices.push(base + a, base + (area > 0 ? b : c), base + (area > 0 ? c : b));
  }
  return { success: true, value: { positions, indices } };
}

/** The open rings that end in one section plane. */
interface IRim {
  readonly points: AutoMovieVector2Tuple[];
  /** Vertex of the walls at each point. */
  readonly vertices: number[];
  /** Pairs of points, each against the direction of the wall beside it. */
  readonly edges: [number, number][];
}
