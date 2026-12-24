import type { IAutoMovieRigSolidMesh } from "@automovie/interface";

import type { IReadingReport } from "./IReadingReport";
import type { ReadingPath } from "./ReadingPath";
import { addFinding } from "./addFinding";

/** Test the triangles of a solid, and of a closed one whether they bound a volume. */
export function checkMesh(
  report: IReadingReport,
  segments: ReadingPath,
  { positions, indices, closed }: IAutoMovieRigSolidMesh,
): void {
  const before: number = report.errors.length;
  for (
    const [field, { length }] of
    [["positions", positions], ["indices", indices]] as const
  )
    if (length === 0 || length % 3 !== 0)
      refuse([...segments, field], length, "Three numbers for each entry, and one entry at least", `The list has ${length} numbers.`, "State whole entries.");
  if (report.errors.length > before) return;
  const count: number = positions.length / 3;
  const edges: Set<number> = new Set<number>();
  let doubled: number = -1;
  let volume: number = 0;
  for (let at: number = 0; at < indices.length; at += 3) {
    const [a, b, c] = [indices[at]!, indices[at + 1]!, indices[at + 2]!];
    if (Math.max(a, b, c) >= count || a === b || b === c || c === a) {
      refuse(
        [...segments, "indices", at],
        [a, b, c],
        `Three different numbers below ${count}`,
        `Triangle ${at / 3} has the vertices ${a}, ${b} and ${c}.`,
        "Name three vertices of the mesh.",
      );
      return;
    }
    for (const [from, to] of [
      [a, b],
      [b, c],
      [c, a],
    ] as const) {
      const edge: number = from * count + to;
      if (edges.has(edge) && doubled < 0) doubled = at;
      edges.add(edge);
    }
    const [ax, ay, az] = [
      positions[3 * a]!,
      positions[3 * a + 1]!,
      positions[3 * a + 2]!,
    ];
    const [bx, by, bz] = [
      positions[3 * b]!,
      positions[3 * b + 1]!,
      positions[3 * b + 2]!,
    ];
    const [cx, cy, cz] = [
      positions[3 * c]!,
      positions[3 * c + 1]!,
      positions[3 * c + 2]!,
    ];
    volume +=
      (ax * (by * cz -
      bz * cy) +
      ay * (bz * cx -
      bx * cz) +
      az * (bx * cy -
      by * cx)) / 6;
  }
  if (closed === false) return;
  let open: number = -1;
  for (const edge of edges) {
    const from: number = Math.floor(edge / count);
    if (edges.has((edge % count) * count + from) === false) {
      open = edge;
      break;
    }
  }
  if (doubled >= 0)
    refuse([...segments, "indices", doubled], doubled / 3, "One triangle on each side of an edge", `Triangle ${doubled / 3} runs along an edge in the direction of an earlier one.`, "Turn the triangle, or remove it.");
  else if (open >= 0)
    refuse([...segments, "closed"], true, "A second triangle at every edge", `The edge from vertex ${Math.floor(open / count)} to ${open % count} has one triangle.`, "Close the surface, or state that it is open.");
  else if ((volume > 0) === false)
    refuse([...segments, "indices"], volume, "Triangles that run counterclockwise seen from outside", `The surface bounds a volume of ${volume} m³.`, "Turn the triangles.");

  function refuse(
    place: ReadingPath,
    value: number | boolean | readonly number[],
    expected: string,
    reason: string,
    fix: string,
  ): void {
    addFinding(report, {
      kind: "range",
      segments: place,
      value,
      expected,
      reason,
      fix,
    });
  }
}
