import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { resolveHumanEyeGlobe } from "../head/eye-globe/resolveHumanEyeGlobe";
import type { IHumanEyeGlobe } from "../skin-appearance/IHumanEyeGlobe";
import { HUMAN_SKIN_ACCURACY } from "./HUMAN_SKIN_ACCURACY";
import { registerHumanEye } from "./registerHumanEye";

const CENTRE: AutoMovieVector3Tuple = [0.09, 1.6, -0.03];

function pocket(radius: number): AutoMovieVector3Tuple[] {
  return ([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as const)
    .map(([x, y, z]) => [CENTRE[0] + radius * x, CENTRE[1] + radius * y, CENTRE[2] + radius * z]);
}

test("the globe is closed, faces outward and bulges at the cornea along the gaze", (): void => {
  const { positions, indices } = registerHumanEye(CENTRE, pocket(0.0125), HUMAN_SKIN_ACCURACY);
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
  const whole = registerHumanEye([0, 0, 0], [], HUMAN_SKIN_ACCURACY, globe);
  const tenth = registerHumanEye([0, 0, 0], [], HUMAN_SKIN_ACCURACY / 10, small);
  assert.deepEqual(tenth.indices, whole.indices);
  tenth.positions.forEach((value, k): void => assert.ok(Math.abs(10 * value - whole.positions[k]!) < 1e-12));
});

test("the globe keeps the person's size, and one too large for its pocket is named", (): void => {
  for (const [diameter, wall, named] of [[24, 0.015, false], [30, 0.019, false], [30, 0.0125, true], [20, 0.005, true]] as const) {
    const notes: IAutoMovieConstructionDiagnostic[] = [];
    const { positions } = registerHumanEye(CENTRE, pocket(wall), HUMAN_SKIN_ACCURACY, resolveHumanEyeGlobe({ diameter }), notes);
    const aside: number = Math.max(...positions.filter((_, i) => i % 3 === 1).map((y) => y - CENTRE[1]));
    assert.ok(Math.abs(aside - diameter / 2000) < 5e-5);
    assert.deepEqual(notes.map(({ contract }) => contract), named ? ["the eyeball lies inside its pocket"] : []);
  }
});
