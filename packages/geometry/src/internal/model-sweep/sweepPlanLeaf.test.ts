import { nclose } from "@automovie/config";
import type { IAutoMoviePhysicalShapeBox, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { identity } from "../rigid-transforms/transform/identity";
import { makeRng } from "../test/engine/makeRng";
import { randomUnitQuaternion } from "../test/engine/randomUnitQuaternion";
import type { ISweepPlanMotion } from "./ISweepPlanMotion";
import { sweepPlanLeaf } from "./sweepPlanLeaf";

const pivot: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const leaf = [pivot, { x: 2, y: 0, z: 0 }] as const;
const piece: IAutoMoviePhysicalShapeBox = {
  kind: "box", id: "piece", material: "wood", halfExtents: { x: 0.5, y: 0.5, z: 0.5 },
  transform: { position: { x: 1, y: 0, z: -1 }, rotation: identity().rotation },
};

test("a vertical leaf reaches the near corner before a quarter turn, even over two complete turns", (): void => {
  // The ray first meets (1.5, -0.5) in the plan.
  const phase = sweepPlanLeaf(leaf, piece, { type: "hinge", pivot, degrees: 720 });
  assert.ok(phase !== null && nclose(phase, Math.atan(1 / 3) / (4 * Math.PI), Number.EPSILON));
  assert.equal(sweepPlanLeaf(leaf, piece, { type: "hinge", pivot, degrees: -90 }), null);
});

test("the tilted box's vertical edge contributes to the plan projection", (): void => {
  const tilted: IAutoMoviePhysicalShapeBox = { ...piece, halfExtents: { x: 0.5, y: 1, z: 0.125 },
    transform: { position: { x: 1, y: 0, z: -2 }, rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 } } };
  assert.equal(sweepPlanLeaf(leaf, tilted,
    { type: "slide", direction: { x: 0, y: 0, z: 1 }, metres: -2 }), 0.5);
});

type Point = readonly [x: number, z: number];

/** The corner outline of a box seen from above, from its eight turned corners alone. */
function outlineOf({ halfExtents, transform: { position, rotation: { x, y, z, w } } }: IAutoMoviePhysicalShapeBox): Point[] {
  const points: Point[] = [];
  for (const a of [-halfExtents.x, halfExtents.x])
    for (const b of [-halfExtents.y, halfExtents.y])
      for (const c of [-halfExtents.z, halfExtents.z])
        points.push([
          position.x + (1 - 2 * (y * y + z * z)) * a + 2 * (x * y - z * w) * b + 2 * (x * z + y * w) * c,
          position.z + 2 * (x * z - y * w) * a + 2 * (y * z + x * w) * b + (1 - 2 * (x * x + y * y)) * c,
        ]);
  points.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  const half = (rising: readonly Point[]): Point[] => {
    const chain: Point[] = [];
    for (const p of rising) {
      while (chain.length > 1 && turn(chain.at(-2)!, chain.at(-1)!, p) <= 0) chain.pop();
      chain.push(p);
    }
    return chain.slice(0, -1);
  };
  return [...half(points), ...half([...points].reverse())];
}

const turn = (o: Point, a: Point, b: Point): number =>
  (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);

/** Whether a segment has a point in a convex outline, by clipping it at each edge. */
function meets(from: Point, to: Point, outline: readonly Point[]): boolean {
  let [enter, exit] = [0, 1];
  for (const [i, a] of outline.entries()) {
    const b = outline[(i + 1) % outline.length]!;
    const [start, end] = [turn(a, b, from), turn(a, b, to)];
    if (start < 0 && end < 0) return false;
    if (start < 0) enter = Math.max(enter, start / (start - end));
    else if (end < 0) exit = Math.min(exit, start / (start - end));
  }
  return enter <= exit;
}

test("the first touch of a leaf and a tilted box is that of their outlines at dense steps", (): void => {
  const random = makeRng(20261231);
  const between = (low: number, high: number): number => low + (high - low) * random();
  const cases = 24;
  let [met, missed] = [0, 0];
  for (let i = 0; i < cases; ++i) {
    const box: IAutoMoviePhysicalShapeBox = {
      ...piece,
      halfExtents: { x: between(0.05, 0.4), y: between(0.05, 0.4), z: between(0.05, 0.4) },
      transform: {
        position: { x: between(-3, 3), y: between(-1, 1), z: between(-3, 3) },
        rotation: randomUnitQuaternion(random),
      },
    };
    const outline = outlineOf(box);
    const angle = between(-720, 720);
    const heading = between(0, 2 * Math.PI);
    const direction: IAutoMovieVector3 = { x: Math.cos(heading), y: 0, z: Math.sin(heading) };
    const metres = between(-4, 4);
    const motions: readonly (readonly [ISweepPlanMotion, (phase: number) => readonly [Point, Point]])[] = [
      [{ type: "hinge", pivot, degrees: angle }, (phase) => {
        const radians = phase * angle * Math.PI / 180;
        return [[0, 0], [2 * Math.cos(radians), -2 * Math.sin(radians)]];
      }],
      [{ type: "slide", direction, metres }, (phase) => {
        const [x, z] = [phase * metres * direction.x, phase * metres * direction.z];
        return [[x, z], [2 + x, z]];
      }],
    ];
    for (const [motion, at] of motions) {
      const first = sweepPlanLeaf(leaf, box, motion);
      const touches = (phase: number): boolean => meets(...at(phase), outline);
      // A turn of 720 degrees moves the free end by 1.3 cm for each step, a slide by 2 mm.
      const last = first === null ? 1 : first - 1e-9;
      for (let k = 0; k <= 2000 && k / 2000 <= last; ++k)
        assert.equal(touches(k / 2000), false, `${motion.type} ${i} at ${k / 2000} before ${first}`);
      if (first === null) ++missed;
      else {
        ++met;
        assert.equal(touches(first + 1e-9), true, `${motion.type} ${i} at ${first}`);
      }
    }
  }
  assert.ok(met > 0 && missed > 0, `${met} touches and ${missed} misses`);
});
