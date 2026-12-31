import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { resolveHumanEyeGlobe } from "../head/eye-globe/resolveHumanEyeGlobe";
import type { IHumanEyeGlobe } from "../skin-appearance/IHumanEyeGlobe";
import { HUMAN_SKIN_ACCURACY } from "./HUMAN_SKIN_ACCURACY";
import { registerHumanEye } from "./registerHumanEye";

const CENTRE: AutoMovieVector3Tuple = [0.09, 1.6, -0.03];

test.each([HUMAN_SKIN_ACCURACY, HUMAN_SKIN_ACCURACY / 2])(
  "the globe at %s m keeps one pole at each end and one row per sector", (accuracy) => {
    const place = registerHumanEye(accuracy);
    const origin = place([0, 0, 0], []);
    const translated = place(CENTRE, []);
    const vertices = origin.positions.length / 3;
    assert.equal(new Set(origin.indices).size, vertices);
    assert.equal(origin.indices.length, 6 * (vertices - 2));
    assert.deepEqual(translated.indices, origin.indices);
    assert.notEqual(translated.indices, origin.indices);
    assert.deepEqual(translated.positions, origin.positions.map((x, i) => CENTRE[i % 3]! + x));
    const rings = new Map<number, number>();
    for (let i = 0; i < origin.positions.length; i += 3) {
      const x = origin.positions[i]!;
      rings.set(x, (rings.get(x) ?? 0) + 1);
    }
    const counts = [...rings.values()];
    assert.equal(counts[0], 1);
    assert.equal(counts.at(-1), 1);
    assert.ok(counts[1]! >= 4 && counts.slice(1, -1).every((n) => n === counts[1]));
  },
);

function pocket(radius: number): AutoMovieVector3Tuple[] {
  return ([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as const)
    .map(([x, y, z]) => [CENTRE[0] + radius * x, CENTRE[1] + radius * y, CENTRE[2] + radius * z]);
}

test("the globe is closed, faces outward and bulges at the cornea along the gaze", (): void => {
  const { positions, indices } = registerHumanEye(HUMAN_SKIN_ACCURACY)(CENTRE, pocket(0.0125));
  const edges: Set<string> = new Set();
  let volume: number = 0;
  for (let t = 0; t < indices.length; t += 3) {
    const [a, b, c] = [indices[t]!, indices[t + 1]!, indices[t + 2]!];
    for (const [from, to] of [[a, b], [b, c], [c, a]]) edges.add(`${from},${to}`);
    const p = (v: number, k: number): number => positions[3 * v + k]! - CENTRE[k]!;
    volume += p(a, 0) * (p(b, 1) * p(c, 2) - p(b, 2) * p(c, 1)) +
      p(a, 1) * (p(b, 2) * p(c, 0) - p(b, 0) * p(c, 2)) + p(a, 2) * (p(b, 0) * p(c, 1) - p(b, 1) * p(c, 0));
  }
  assert.equal(edges.size, indices.length);
  for (const edge of edges) assert.ok(edges.has(edge.split(",").reverse().join(",")));
  assert.ok(volume > 0);
  const forward: number[] = positions.filter((_, i) => i % 3 === 0).map((x) => x - CENTRE[0]);
  assert.ok(Math.max(...forward) > -Math.min(...forward));
});

test("a globe a tenth as large is divided alike for a tenth of the error", (): void => {
  const globe: IHumanEyeGlobe.IDimensions = resolveHumanEyeGlobe();
  const small: IHumanEyeGlobe.IDimensions = {
    radial: globe.radial / 10, axialLength: globe.axialLength / 10, cornealRadius: globe.cornealRadius / 10,
    limbusRadius: globe.limbusRadius / 10, pupilRadius: globe.pupilRadius / 10,
  };
  const whole = registerHumanEye(HUMAN_SKIN_ACCURACY, globe)([0, 0, 0], []);
  const tenth = registerHumanEye(HUMAN_SKIN_ACCURACY / 10, small)([0, 0, 0], []);
  assert.deepEqual(tenth.indices, whole.indices);
  tenth.positions.forEach((value, k): void => assert.ok(Math.abs(10 * value - whole.positions[k]!) < 1e-12));
});

test("the globe keeps the person's size, and one too large for its pocket is named", (): void => {
  for (const [diameter, wall, named] of [[24, 0.015, false], [30, 0.019, false], [30, 0.0125, true], [20, 0.005, true]] as const) {
    const notes: IAutoMovieConstructionDiagnostic[] = [];
    const { positions } = registerHumanEye(HUMAN_SKIN_ACCURACY, resolveHumanEyeGlobe({ diameter }))(CENTRE, pocket(wall), notes);
    const aside: number = Math.max(...positions.filter((_, i) => i % 3 === 1).map((y) => y - CENTRE[1]));
    assert.ok(Math.abs(aside - diameter / 2000) < 5e-5);
    assert.deepEqual(notes.map(({ contract }) => contract), named ? ["the eyeball lies inside its pocket"] : []);
  }
});

test.each([16, 32])("a centre hit ends pocket clearance before %i later triangles", (count) => {
  const place = registerHumanEye(HUMAN_SKIN_ACCURACY);
  const centre: AutoMovieVector3Tuple = [0, 0, 0];
  const clear = place(centre, []);
  const points: AutoMovieVector3Tuple[] = [];
  for (let i = 0; i < count; ++i) {
    // Every vertex clears. The last triangle cuts deepest.
    const x = i + 1 === count ? 0.005 : 0.009;
    points.push([x, -0.02, -0.02], [x, 0.02, -0.02], [x, 0, 0.02]);
  }
  const deepest: IAutoMovieConstructionDiagnostic[] = [];
  place(centre, points.slice(-3), deepest, [0, 1, 2]);
  assert.equal(deepest.length, 1);
  assert.match(deepest[0]!.detail, /mm through/u);
  const hit = [{
    node: "eye.pocket",
    contract: "the eyeball lies inside its pocket",
    detail: "The pocket passes through the centre of the left eye.",
  }];
  const work: number[] = [];
  for (const mode of ["point", "interior", "edge", "point"]) {
    const edge: AutoMovieVector3Tuple[] = [[0, -1 / 64, 0], [0, 1 / 64, 0], [0, 0, 1 / 64]];
    const pocket = mode === "edge" ? [...edge, ...points] : mode === "point" ? [centre, ...points] : points;
    const start = mode === "point" ? 1 : 0;
    let visits = 0;
    const faces = new Proxy(Array.from({ length: pocket.length - start }, (_, i) => i + start), {
      get(target, key) {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++visits;
        return Reflect.get(target, key);
      },
    });
    const notes: IAutoMovieConstructionDiagnostic[] = [];
    const mesh = place(centre, pocket, notes, faces);
    assert.deepEqual(notes, mode === "interior" ? deepest : hit);
    assert.deepEqual(mesh, clear);
    assert.notEqual(mesh.positions, clear.positions);
    assert.notEqual(mesh.indices, clear.indices);
    if (mode === "interior") assert.ok(visits > 0);
    work.push(visits);
  }
  assert.equal(work[0], 0, JSON.stringify(work));
  assert.ok(work[1]! <= 3 * count);
  assert.ok(work[2]! <= 3);
  assert.equal(work[3], 0);
});

test("a pocket face crosses the globe between clear corners", () => {
  const place = registerHumanEye(HUMAN_SKIN_ACCURACY);
  const centre: AutoMovieVector3Tuple = [0, 0, 0];
  const points: AutoMovieVector3Tuple[] = [
    [0.005, -0.02, -0.02], [0.005, 0.02, -0.02], [0.005, 0, 0.02],
  ];
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const first = place(centre, points, notes);
  assert.equal(notes.length, 0);
  const second = place(centre, points, notes, [0, 1, 2]);
  assert.equal(notes.length, 1);
  assert.match(notes[0]!.detail, /mm through/);
  assert.deepEqual(first, second);
  assert.notEqual(first.positions, second.positions);
  assert.notEqual(first.indices, second.indices);
  place(centre, [centre, ...points], notes);
  assert.equal(notes.length, 2);
  assert.match(notes[1]!.detail, /centre/);
});
