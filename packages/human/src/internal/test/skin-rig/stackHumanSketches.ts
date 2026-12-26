import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";

import type { IHumanSkinSketch } from "../../profile-loft/IHumanSkinSketch";
import type { readHumanSkinMeasures } from "./readHumanSkinMeasures";

type Surface = Pick<Parameters<typeof readHumanSkinMeasures>[0], "positions" | "indices" | "surface">;

/** The parts that the measures of a body are read on, with the name of each on the finished skin. */
const PARTS: readonly (readonly [part: string, owner: string])[] = [
  ["trunk", "trunk"],
  ["head", "head.mass"],
  ["arm", "arm.left"],
  ["thumb", "finger.left.thumb"],
  ["leg", "leg.left"],
  ["leg.right", "leg.right"],
  ["foot", "leg.left.foot"],
];

/**
 * Close the drawn sections of a body into one surface for each part, before the parts are joined.
 *
 * Paired measures are read on the left. The hip needs both thighs, so the leg stands in the mirror
 * on the right where no other is drawn.
 *
 * @param sketches Sections in millimetres left, up and forward.
 * @returns The surface in metres forward, up and right, as the finished skin has it.
 */
export function stackHumanSketches(sketches: Readonly<Record<string, IHumanSkinSketch>>): Surface {
  const positions: number[] = [];
  const indices: number[] = [];
  const coordinates: number[] = [];
  PARTS.forEach(([part, owner], number) => {
    const mirrored: boolean = owner === "leg.right";
    const sketch: IHumanSkinSketch | undefined = sketches[part] ?? (mirrored ? sketches.leg : undefined);
    assert.ok(sketch?.start && sketch.end, `The part ${part} is absent or open.`);
    const { rows, start, end } = sketch;
    // One point that lies nowhere empties every cut through the whole surface.
    const lost: number = rows.findIndex((row) => row.some((point) => !point.every(Number.isFinite)));
    assert.equal(lost, -1, `Section ${lost} of ${rows.length} of the part ${part} has a point nowhere, at place ${sketch.places?.[lost]}.`);
    assert.ok([...start, ...end].every(Number.isFinite), `The part ${part} ends nowhere.`);
    const add = ([x, y, z]: AutoMovieVector3Tuple): number => {
      coordinates.push(number, 0, 0);
      return positions.push(z / 1000, y / 1000, (mirrored ? x : -x) / 1000) / 3 - 1;
    };
    // A mirror turns every face.
    const face = (a: number, b: number, c: number): void => {
      indices.push(a, ...(mirrored ? [c, b] : [b, c]));
    };
    const first: number = add(start);
    const last: number = add(end);
    const rings: readonly (readonly number[])[] = rows.map((row) => row.map(add));
    rings.forEach((ring, i) => ring.forEach((a, j) => {
      const next: number = (j + 1) % ring.length;
      const b: number = ring[next]!;
      const below: readonly number[] | undefined = rings[i - 1];
      if (below) {
        face(below[j]!, below[next]!, b);
        face(below[j]!, b, a);
      } else face(first, b, a);
      if (i + 1 === rings.length) face(last, a, b);
    }));
  });
  return { positions, indices, surface: { coordinates, owners: PARTS.map(([, owner]) => owner) } };
}
