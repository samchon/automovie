import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IHumanAttachment } from "./IHumanAttachment";
import type { readHumanAttachmentFrame } from "./readHumanAttachmentFrame";

/**
 * Undo the joint motion and earlier shapes in a keyed attachment.
 *
 * @param roots Attachment vertices grouped by root.
 * @param rest Rest positions and normals.
 * @param draw Vertices and normals drawn on the posed body.
 * @param prior Earlier shapes with their weights in this pose.
 * @param read Frame of a root in this pose.
 * @returns The remaining displacement and whether a root collapsed.
 */
export function undoHumanAttachment(
  roots: IHumanAttachment["roots"],
  { positions, normals }: IHumanAttachment["draw"],
  draw: IHumanAttachment["draw"],
  prior: readonly [IShape, number][],
  read: (index: number) => ReturnType<typeof readHumanAttachmentFrame>,
): IShape & { lost: boolean } {
  const shift = new Float32Array(positions.length);
  const turn = new Float32Array(normals.length);
  let lost = false;
  const drawnPositions: Float32Array = draw.positions;
  const drawnNormals: Float32Array = draw.normals;
  const priorCount: number = prior.length;
  let vertex: number = 0;
  for (let index: number = 0; index < roots.length; ++index) {
    const root: IHumanAttachment["roots"][number] = roots[index]!;
    const frame = read(index);
    if (frame === null) {
      lost = true;
      vertex += root.count;
      continue;
    }
    const { ox, oy, oz, solve } = frame;
    const a3: number = 3 * vertex;
    const ax: number = positions[a3]!;
    const ay: number = positions[a3 + 1]!;
    const az: number = positions[a3 + 2]!;
    for (const end: number = vertex + root.count; vertex < end; ++vertex) {
      const v3: number = 3 * vertex;
      const place = solve([
        drawnPositions[v3]! - ox,
        drawnPositions[v3 + 1]! - oy,
        drawnPositions[v3 + 2]! - oz,
      ]);
      const normal = solve([
        drawnNormals[v3]!,
        drawnNormals[v3 + 1]!,
        drawnNormals[v3 + 2]!,
      ]);
      const invSize: number = 1 /
        AutoMovieGeometryMath.hypot(normal[0], normal[1], normal[2]);
      let h0: number = ax + place[0] - positions[v3]!;
      let h1: number = ay + place[1] - positions[v3 + 1]!;
      let h2: number = az + place[2] - positions[v3 + 2]!;
      let f0: number = normal[0] * invSize - normals[v3]!;
      let f1: number = normal[1] * invSize - normals[v3 + 1]!;
      let f2: number = normal[2] * invSize - normals[v3 + 2]!;
      for (let p: number = 0; p < priorCount; ++p) {
        const entry: [IShape, number] = prior[p]!;
        const pShape: IShape = entry[0];
        const w: number = entry[1];
        h0 -= w * pShape.shift[v3]!;
        h1 -= w * pShape.shift[v3 + 1]!;
        h2 -= w * pShape.shift[v3 + 2]!;
        f0 -= w * pShape.turn[v3]!;
        f1 -= w * pShape.turn[v3 + 1]!;
        f2 -= w * pShape.turn[v3 + 2]!;
      }
      shift[v3] = h0;
      shift[v3 + 1] = h1;
      shift[v3 + 2] = h2;
      turn[v3] = f0;
      turn[v3 + 1] = f1;
      turn[v3 + 2] = f2;
    }
  }
  return { shift, turn, lost };
}

/** One shape's displacement of every attachment vertex. */
interface IShape {
  readonly shift: Float32Array;
  readonly turn: Float32Array;
}
