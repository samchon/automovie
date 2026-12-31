import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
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

/** Sweeps after which the bends of a cubic no longer change. Each takes at least half of what is left of the error. */
const SWEEPS: number = 40;

/**
 * Close the drawn sections of a body into one surface for each part, before the parts are joined.
 *
 * The loft runs a periodic cubic through the points of a section. So does this surface, with one more point between each two: chords
 * alone would cut off the ends of a flat section and take 2 mm from the tape of a broad hand.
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
    const { rows, start, end, corners = [] } = sketch;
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
    const rings: readonly (readonly number[])[] = rows.map((row) => roundRow(row, corners).map(add));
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

/** The points of a section and, between each two, the middle of the periodic cubic over their chords, which ends without bend at a corner. */
function roundRow(row: readonly AutoMovieVector3Tuple[], corners: readonly number[]): AutoMovieVector3Tuple[] {
  const n: number = row.length;
  const steps: number[] = row.map((point, i) => AutoMovieGeometrySolidVector.distance(point, row[(i + 1) % n]!));
  // Points that meet have no curve between them.
  if (steps.some((step) => step === 0)) return [...row];
  const bends: AutoMovieVector3Tuple[] = row.map(() => [0, 0, 0]);
  for (let sweep: number = 0; sweep < SWEEPS; ++sweep)
    for (let i: number = 0; i < n; ++i) {
      if (corners.includes(i)) continue;
      const [before, after]: [number, number] = [(i + n - 1) % n, (i + 1) % n];
      const [h, k]: [number, number] = [steps[before]!, steps[i]!];
      bends[i] = AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.combine([
        [6 / k, row[after]!], [-6 / k - 6 / h, row[i]!], [6 / h, row[before]!], [-h, bends[before]!], [-k, bends[after]!],
      ]), 1 / (2 * (h + k)));
    }
  return row.flatMap((point, i): AutoMovieVector3Tuple[] => {
    const [next, h]: [number, number] = [(i + 1) % n, steps[i]!];
    return [point, AutoMovieGeometrySolidVector.combine([[0.5, point], [0.5, row[next]!], [-h * h / 16, bends[i]!], [-h * h / 16, bends[next]!]])];
  });
}
