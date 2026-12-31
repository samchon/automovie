import type { IAutoMovieVector2 } from "@automovie/interface";

import type { ICutMesh } from "./ICutMesh";
import { meshCutPanel } from "./meshCutPanel";

/**
 * Prepare the division of the pieces of one garment into faces.
 *
 * A piece is divided again only when its stations, its lines or its spacing have changed, so a
 * garment that is sewn again without a faulty statement divides only the pieces that this
 * statement had touched. A piece that cannot be divided is tried again.
 *
 * @returns A function that writes the points and faces of a piece behind those written so far. It takes
 *   the draw vertices of the outline, then of the rim of each hole in it, and returns the edges
 *   of each line as pairs of draw vertices, on the piece's outline too, and the draw vertex at
 *   each point of a line, or -1 where a dart leaves no cloth.
 */
export function cutTriangles(): (
  rings: readonly number[][],
  flat: IAutoMovieVector2[],
  panels: string[],
  indices: number[],
  near: number,
  spacing?: number,
  lines?: readonly (readonly IAutoMovieVector2[])[],
) => { edges: [number, number][][]; places: number[][] } {
  const kept: Map<string, IDivided> = new Map();
  return (rings, flat, panels, indices, near, spacing, lines = []) => {
    const base: number[] = rings.flat();
    const panel: string = panels[base[0]!]!;
    const loops = rings.map((loop) => loop.map((i) => flat[i]!));
    let divided: IDivided | undefined = kept.get(panel);
    if (
      !divided ||
      divided.near !== near ||
      divided.spacing !== spacing ||
      !alike(divided.loops, loops) ||
      !alike(divided.lines, lines)
    ) {
      divided = {
        loops,
        lines,
        near,
        spacing,
        mesh: meshCutPanel(panel, loops, near, spacing, lines),
      };
      kept.set(panel, divided);
    }
    const { mesh } = divided;
    const offset: number = flat.length - base.length;
    const draw = (vertex: number): number => vertex < base.length
      ? base[vertex]!
      : offset + vertex;
    for (const [x, y] of mesh.points.slice(base.length)) {
      flat.push({ x, y });
      panels.push(panel);
    }
    for (const face of mesh.faces)
      for (const vertex of face) indices.push(draw(vertex));
    return {
      edges: mesh.edges.map((edges) =>
        edges.map(([a, b]): [number, number] => [draw(a), draw(b)]),
      ),
      places: mesh.places.map((places) =>
        places.map((vertex) => vertex < 0 ? -1 : draw(vertex)),
      ),
    };
  };
}

/** The faces of a piece with all that they were made from. */
interface IDivided {
  readonly loops: readonly (readonly IAutoMovieVector2[])[];
  readonly lines: readonly (readonly IAutoMovieVector2[])[];
  readonly near: number;
  readonly spacing: number | undefined;
  readonly mesh: ICutMesh;
}

/** Whether two lists of lines have the same points in the same order. */
function alike(
  before: readonly (readonly IAutoMovieVector2[])[],
  after: readonly (readonly IAutoMovieVector2[])[],
): boolean {
  return before.length === after.length && before.every((line, i) => {
    const other: readonly IAutoMovieVector2[] = after[i]!;
    return line.length === other.length && line.every((point, j) =>
      Object.is(point.x, other[j]!.x) && Object.is(point.y, other[j]!.y));
  });
}
