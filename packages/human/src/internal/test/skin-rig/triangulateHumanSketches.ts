import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";

import type { IHumanSkinSketch } from "../../profile-loft/IHumanSkinSketch";

// Keep each piece separate. The two triangulations distinguish a choice of
// diagonal from a change already present in the section coordinates.
interface IPart {
  readonly sketch: IHumanSkinSketch;
  readonly owner: string;
  /** Drawn in the mirror, on the right. */
  readonly mirrored?: true;
}

/** Close each part separately, using the same diagonal on every quad. Output is metres forward, up and right. */
export function triangulateHumanSketches(parts: readonly IPart[], flip: boolean) {
  const positions: number[] = [];
  const indices: number[] = [];
  const coordinates: number[] = [];
  for (const [part, { sketch: { rows, start, end }, mirrored }] of parts.entries()) {
    assert.ok(start && end);
    const side: 1 | -1 = mirrored ? -1 : 1;
    const from: number = indices.length;
    const add = ([x, y, z]: AutoMovieVector3Tuple): number => {
      coordinates.push(part, 0, 0);
      return positions.push(z / 1000, y / 1000, -side * x / 1000) / 3 - 1;
    };
    const first = add(start);
    const last = add(end);
    const width = rows[0]!.length;
    rows.forEach((row, i) => {
      assert.equal(row.length, width);
      const base = positions.length / 3;
      for (const point of row) add(point);
      for (let j = 0; j < width; ++j) {
        const a = base + j;
        const b = base + (j + 1) % width;
        if (!i) indices.push(first, b, a);
        else if (flip) indices.push(a - width, b - width, a, a, b - width, b);
        else indices.push(a - width, b - width, b, a - width, b, a);
        if (i + 1 === rows.length) indices.push(last, a, b);
      }
    });
    // A mirror turns every face.
    if (mirrored)
      for (let i: number = from; i < indices.length; i += 3)
        [indices[i + 1], indices[i + 2]] = [indices[i + 2]!, indices[i + 1]!];
  }
  return { positions, indices, surface: { coordinates, owners: parts.map(({ owner }) => owner) } };
}
