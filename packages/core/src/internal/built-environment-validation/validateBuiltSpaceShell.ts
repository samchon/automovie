import type {
  IAutoMovieSpaceShell,
  IAutoMovieVector3,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import { signedBuiltSpaceShellVolume } from "../built-space-volume/signedBuiltSpaceShellVolume";
import { cross } from "../vectors/vector3/cross";
import { length } from "../vectors/vector3/length";
import { subtract } from "../vectors/vector3/subtract";
import { FACET_AREA_EPSILON } from "./FACET_AREA_EPSILON";

export function validateBuiltSpaceShell(
  shell: IAutoMovieSpaceShell,
  path: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  if (shell.vertices.length < 4)
    collector.push(
      "range",
      `${path}.vertices`,
      `a closed shell needs at least 4 vertices, but had ${shell.vertices.length}`,
      shell.vertices.length,
    );
  if (shell.triangles.length < 12 || shell.triangles.length % 3 !== 0) {
    collector.push(
      "range",
      `${path}.triangles`,
      `a closed shell needs at least 4 triangles as whole index triples, but had ${shell.triangles.length} indices`,
      shell.triangles.length,
    );
    return;
  }
  const bad: number = shell.triangles.findIndex(
    (index: number): boolean => index < 0 || index >= shell.vertices.length,
  );
  if (bad !== -1) {
    collector.push(
      "range",
      `${path}.triangles[${bad}]`,
      `shell triangle index must name one of the ${shell.vertices.length} vertices, but was ${shell.triangles[bad]}`,
      shell.triangles[bad],
    );
    return;
  }
  const edges: Map<string, number> = new Map();
  for (let face: number = 0; face < shell.triangles.length; face += 3) {
    const corners: number[] = [
      shell.triangles[face]!,
      shell.triangles[face + 1]!,
      shell.triangles[face + 2]!,
    ];
    const a: IAutoMovieVector3 = shell.vertices[corners[0]!]!;
    const b: IAutoMovieVector3 = shell.vertices[corners[1]!]!;
    const c: IAutoMovieVector3 = shell.vertices[corners[2]!]!;
    const one: IAutoMovieVector3 = subtract(b, a);
    const other: IAutoMovieVector3 = subtract(c, a);
    // The doubled area, against the square of the longer side from a.
    const area: number = length(cross(one, other));
    const side: number = Math.max(length(one), length(other));
    // Cross products of finite vertices can overflow binary64.
    if (
      area <= FACET_AREA_EPSILON * side * side ||
      overflowsBinary64(area)
    ) {
      collector.push(
        "range",
        `${path}.triangles[${face}]`,
        `shell triangle ${face / 3} needs non-negligible area that does not overflow binary64`,
        corners,
      );
      return;
    }
    for (let corner: number = 0; corner < 3; ++corner) {
      const key: string = `${corners[corner]}>${corners[(corner + 1) % 3]}`;
      edges.set(key, (edges.get(key) ?? 0) + 1);
    }
  }
  for (const [key, count] of edges)
    if (count !== 1 || edges.get(key.split(">").reverse().join(">")) !== 1) {
      collector.push(
        "type",
        `${path}.triangles`,
        `shell is not closed: directed edge ${key} is not matched by exactly one facet and one opposite facet`,
        key,
      );
      return;
    }
  const volume: number = signedBuiltSpaceShellVolume(shell);
  if (volume <= 0 || overflowsBinary64(volume))
    collector.push(
      "range",
      `${path}.triangles`,
      "shell needs positive signed volume that does not overflow binary64: wind its facets counter-clockwise seen from outside the solid",
      volume,
    );
}
