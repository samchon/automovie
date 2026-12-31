import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { findTurnedLoftFaces } from "./findTurnedLoftFaces";
import { findWidestLoftStep } from "./findWidestLoftStep";
import { loftFaceMargin } from "./loftFaceMargin";

/**
 * Lay out again the faces of a contour that lie turned over against the surface.
 *
 * Where cells of very different sizes meet, a vertex can land beyond the faces
 * around it. Every vertex of such a face and its direct neighbors then go to the
 * place farthest inside the sides around them and land on the surface again. The
 * mean of the neighbors would not do: it lies between them, while beside a crease
 * that bends into the patch the vertex belongs beyond them. A step in a
 * tangent plane can land across a crease. Shorten it until the landed patch
 * improves without turning any other face over.
 *
 * Vertices on a crease slide along it. Where a crease occupies two rows of
 * cells it can seem to branch or end. Only a vertex known to belong to a
 * crossing of two skins can leave such a corner for its own cell.
 *
 * @param contour Its positions and normals change in place. Reflected vertices
 *   follow the first `neighbors.length`, which alone are moved. `land` brings a
 *   vertex onto the surface and sets its normal. Its return value records
 *   the reading if the step is taken. `reflect` updates the reflection and
 *   the normals of the affected creases.
 * @reference [Freitag and Plassmann](https://ftp.mcs.anl.gov/pub/tech_reports/reports/P749.pdf): maximize the least signed area around a vertex.
 */
export function unfoldLoftFaces(contour: {
  /** Initial ordered scan, when the caller has already checked the contour. */
  readonly turned?: readonly (readonly number[])[];
  readonly positions: number[];
  readonly normals: number[];
  readonly faces: readonly (readonly number[])[];
  readonly neighbors: readonly ReadonlySet<number>[];
  readonly creased: readonly boolean[];
  readonly land: (id: number) => () => void;
  /** Centre of a cell on a two-skin crossing, or null at an end or a corner. */
  readonly crossing: (id: number) => AutoMovieVector3Tuple | null;
  readonly reflect: (
    id: number,
    sharp: ReadonlySet<number>,
    patch: readonly (readonly number[])[],
  ) => void;
}): void {
  const { positions, normals, faces, neighbors, creased, land, reflect } =
    contour;
  const count: number = neighbors.length;
  let turned: readonly (readonly number[])[] = contour.turned ?? findTurnedLoftFaces(contour);
  if (!turned.length) return;
  // A step also turns the normals of the creased corners of its faces.
  // Collect all faces that use such a normal, in their original order.
  const rings: number[][] = Array.from({ length: count }, () => []);
  faces.forEach((face, f) => {
    for (const id of face) {
      const ring: number[] = rings[id % count]!;
      if (ring.at(-1) !== f) ring.push(f);
    }
  });
  const margin = (face: readonly number[]): number => loftFaceMargin(
    positions,
    normals,
    face,
  );
  // Faces, rings, and crease membership are invariant across rounds; prepare each vertex's ring once.
  const prepared: (
    | {
        readonly sides: readonly [number, number][];
        readonly sharp: ReadonlySet<number>;
        readonly patch: readonly (readonly number[])[];
      }
    | undefined
  )[] = new Array<undefined>(count);
  const infoOf = (id: number) => {
    let info = prepared[id];
    if (!info) {
      const ring: number[] = rings[id]!;
      const sides: [number, number][] = [];
      const sharp: Set<number> = new Set();
      for (const f of ring) {
        const face = faces[f]!;
        for (const corner of face)
          if (creased[corner % count]) sharp.add(corner % count);
        const at: number = face.indexOf(id);
        if (at < 0 || creased[id]) continue;
        for (let i = 1; i + 1 < face.length; ++i)
          sides.push([face[(at + i) % face.length]!, face[(at + i + 1) % face.length]!]);
      }
      const affected: Set<number> = new Set(ring);
      for (const corner of sharp)
        for (const f of rings[corner]!) affected.add(f);
      const patch: (readonly number[])[] = [...affected]
        .sort((a, b) => a - b)
        .map((f) => faces[f]!);
      info = { sides, sharp, patch };
      prepared[id] = info;
    }
    return info;
  };
  for (let round = 0; round < ROUNDS && turned.length; ++round) {
    const loose: Set<number> = new Set(
      turned.flatMap((face) => face.map((id) => id % count)),
    );
    for (const id of [...loose])
      for (const other of neighbors[id]!) loose.add(other % count);
    let moved: boolean = false;
    for (const id of loose) {
      const { sides, sharp, patch } = infoOf(id);
      const step: AutoMovieVector3Tuple | null = creased[id]
        ? slide(id)
        : findWidestLoftStep({ positions, normals, vertex: id, sides });
      if (!step) continue;
      const before: number[] = patch.map(margin);
      const least: number = Math.min(...before);
      const here: number[] = positions.slice(3 * id, 3 * id + 3);
      const normal: number[] = normals.slice(3 * id, 3 * id + 3);
      // Up to four halvings. A sixteenth of a cell is still above the landing error.
      for (let share = 1; share >= 1 / 16; share /= 2) {
        for (let a = 0; a < 3; ++a)
          positions[3 * id +
          a] = here[a]! + share * step[a]!;
        const keep = land(id);
        reflect(id, sharp, patch);
        if (
          patch.every(
          (face, i) => margin(face) > (before[i]! > 0 ? Math.max(0, least) : least),
        )
        ) {
          keep();
          moved = true;
          break;
        }
        for (let a = 0; a < 3; ++a) {
          positions[3 * id + a] = here[a]!;
          normals[3 * id + a] = normal[a]!;
        }
        reflect(id, sharp, patch);
      }
    }
    if (!moved) break;
    turned = findTurnedLoftFaces({ positions, normals, faces: turned });
  }

  /** Step of a vertex along its crease to the mean of its two neighbors there. */
  function slide(id: number): AutoMovieVector3Tuple | null {
    const ring: number[] = [...neighbors[id]!].filter(
      (other) => creased[other % count],
    );
    if (ring.length !== 2) {
      const home = contour.crossing(id);
      if (!home || !rings[id]!.some((f) => margin(faces[f]!) <= 0)) return null;
      return [
        home[0] - positions[3 * id]!,
        home[1] - positions[3 * id + 1]!,
        home[2] - positions[3 * id + 2]!,
      ];
    }
    const way: number[] = [0, 1, 2].map((a) =>
      ring.reduce((sum, other) => sum + positions[3 * other + a]! - positions[3 * id + a]!, 0) / 2);
    const rise: number = way.reduce(
      (sum, v, a) => sum + v * normals[3 * id + a]!,
      0,
    );
    const [x, y, z] = way.map(
      (v, a) => v - rise * normals[3 * id + a]!,
    ) as AutoMovieVector3Tuple;
    return [x, y, z];
  }
}

/**
 * Most rounds of laying turned faces out again. A round carries the rim of a
 * patch one vertex further in, and a turned face is caused by the few cells
 * around one vertex, so twelve reach across any such patch. The number bounds
 * the work. What is turned after it stays, and the caller tells it.
 */
const ROUNDS: number = 12;
