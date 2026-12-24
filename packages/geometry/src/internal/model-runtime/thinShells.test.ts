import type { IAutoMovieModelShape, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IModelForm } from "../model-form/IModelForm";
import { modelForms } from "../model-form/modelForms";
import { surfaceMoments } from "../physical-mass-properties/surfaceMoments";
import { thinShells } from "./thinShells";

function build(shape: IAutoMovieModelShape): readonly IModelForm[] {
  const result: ReturnType<typeof modelForms> = modelForms({ shape, physical: true });
  assert.ok(result.success, JSON.stringify(result));
  return result.value;
}

const near = (actual: number, expected: number, within: number): void =>
  assert.ok(Math.abs(actual - expected) <= within, `${actual} is not ${expected}`);

test("a cube, a ball and an open pipe of thin wall turn as their surfaces", (): void => {
  const [cube] = thinShells(build({ type: "box", width: 1, height: 1, depth: 1 }), "cube");
  // Two faces lie half an edge from the axis and turn as plates, and four stand round it: 5/18 of the square.
  for (const moment of Object.values(cube!.unit)) near(moment, 5 / 18, 1e-12);
  assert.equal(cube!.volume, 1);
  const [ball] = thinShells(build({ type: "sphere", radius: 2 }), "ball");
  assert.deepEqual(ball!.unit, { x: 8 / 3, y: 8 / 3, z: 8 / 3 });
  // A pipe of 64 flat sides without lids. A side's mean square from the axis is that of its middle and a twelfth of its own.
  const sides: number = 64;
  const [pipe] = thinShells(build({ type: "revolution", segments: sides,
    profile: [{ x: 0.5, y: 0 }, { x: 0.5, y: 3 }] }), "pipe");
  const half: number = Math.sin(Math.PI / sides);
  const axial: number = 0.25 * (1 - (2 / 3) * half * half);
  const across: number = axial / 2 + 9 / 12;
  const moments: number[] = Object.values(pipe!.unit).sort((a, b) => a - b);
  for (const [i, expected] of [axial, across, across].entries()) near(moments[i]!, expected, 1e-12);
  near(pipe!.centroid.y, 1.5, 1e-12);
});

test("the faces in which the solids of one part meet carry none of its mass", (): void => {
  // Three straight lengths of a square bar are one bar of the same surface.
  const bar = (segments: number): readonly IModelForm[] => build({ type: "extrusion",
    outer: [{ x: -1, y: -1 }, { x: 1, y: -1 }, { x: 1, y: 1 }, { x: -1, y: 1 }],
    course: { along: { pieces: [{ length: 6 }] }, segments } });
  const [whole] = thinShells(bar(1), "bar");
  const lengths = thinShells(bar(3), "bar");
  assert.equal(lengths.length, 3);
  near(lengths.reduce((sum, { volume }) => sum + volume, 0), whole!.volume, 1e-12);
  // The two outer lengths have a lid of 4 and four sides of 4 each, the middle one its sides alone, out of 56.
  for (const [i, area] of [20, 16, 20].entries()) near(lengths[i]!.volume, 24 * area / 56, 1e-12);
  const middle: number = lengths.reduce((sum, { volume, centroid }) => sum + volume * centroid.z, 0) / 24;
  near(middle, whole!.centroid.z, 1e-12);
});

test("a surface far from its frame keeps its moments, and one without area has none", (): void => {
  const square = (far: number): IAutoMovieVector3[][] => [[[0, 0], [1, 0], [1, 1], [0, 1]].map(([x, y]) =>
    ({ x: x! + far, y: y!, z: 0 }))];
  const { area, unit, centroid } = surfaceMoments(square(2 ** 20));
  assert.equal(area, 1);
  assert.equal(centroid.x, 2 ** 20 + 0.5);
  const moments: number[] = Object.values(unit).sort((a, b) => a - b);
  for (const [i, expected] of [1 / 12, 1 / 12, 1 / 6].entries()) near(moments[i]!, expected, 1e-15);
  assert.equal(surfaceMoments([]).area, 0);
});
