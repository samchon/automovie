import { assert, test } from "../../../../test/src/support/unit";
import { AutoMovieArchetypeQuadrupedMotion } from "../index";

test("A minimum-jerk foot swing stays inside its actual endpoint and lift domain", (): void => {
  const findings: string[] = [];
  const swing = AutoMovieArchetypeQuadrupedMotion.prepareSwing();
  for (const [u, along, rise] of [
    [0, 0, 0],
    [0.125, 0.01605224609375, 0.103515625],
    [0.25, 0.103515625, 0.5],
    [0.5, 0.5, 1],
    [0.75, 0.896484375, 0.5],
    [0.875, 0.98394775390625, 0.103515625],
    [1, 1, 0],
  ] as const) {
    const actual: AutoMovieArchetypeQuadrupedMotion.ISwingResult = swing(u);
    if (actual.along !== along || actual.rise !== rise)
      findings.push(`${u}: the path missed its literal quintic anchor`);
  }

  let previous: number = 0;
  for (let index: number = 0; index <= 4096; index++) {
    const u: number = index / 4096;
    const actual: AutoMovieArchetypeQuadrupedMotion.ISwingResult =
      observe(u);
    const reverse: AutoMovieArchetypeQuadrupedMotion.ISwingResult =
      observe(1 - u);
    if (actual.along < previous || actual.rise !== reverse.rise)
      findings.push(`${u}: progress reversed or lift lost time symmetry`);
    previous = actual.along;
  }
  for (let exponent: number = 2; exponent <= 53; exponent++) {
    const gap: number = 2 ** -exponent;
    for (const u of [gap, 1 - gap, 0.5 - gap, 0.5 + gap]) observe(u);
  }
  const mutated: AutoMovieArchetypeQuadrupedMotion.ISwingResult = swing(0.25);
  mutated.along = -1;
  mutated.rise = -1;
  const repeat: AutoMovieArchetypeQuadrupedMotion.ISwingResult = swing(0.25);
  if (repeat.along !== 0.103515625 || repeat.rise !== 0.5)
    findings.push("a result mutation changed the prepared path");
  assert.deepEqual(findings, [], "bounded actual foot-swing shares");

  /** Domain bounds are semantic constraints and receive no numerical slack. */
  function observe(u: number): AutoMovieArchetypeQuadrupedMotion.ISwingResult {
    const actual: AutoMovieArchetypeQuadrupedMotion.ISwingResult = swing(u);
    if (
      actual.along < 0 ||
      actual.along > 1 ||
      actual.rise < 0 ||
      actual.rise > 1
    )
      findings.push(`${u}: a physical goal share left [0,1]`);
    return actual;
  }
});
