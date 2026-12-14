import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { FILM_REFINEMENT_ANGLE } from "../film-tolerance/FILM_REFINEMENT_ANGLE";
import { prepareRotorcraftArcPhase } from "./prepareRotorcraftArcPhase";

describe("prepareRotorcraftArcPhase", (): void => {
  test("integrates smooth angular-speed profiles to unwrapped radian phases within film refinement tolerance", (): void => {
    // Rotor 0: speed(t) = 10 + 3 t^2 -> exact integral on [0, t] is 10 t + t^3.
    // Rotor 1: speed(t) = 20 + 4 * sin(t) -> exact integral on [0, t] is 20 t + 4 * (1 - cos t).
    const speed = (t: number): number[] => [10 + 3 * t * t, 20 + 4 * Math.sin(t)];
    const phase = prepareRotorcraftArcPhase(2, speed(0), speed(2), speed);
    assert.ok(phase !== undefined);

    const refinementRadians: number = (FILM_REFINEMENT_ANGLE * Math.PI) / 180;
    assert.deepEqual(phase(0), [0, 0]);
    for (const t of [0.25, 0.7, 1.3, 2]) {
      const [p0, p1] = phase(t) as [number, number];
      const expected0: number = 10 * t + t ** 3;
      const expected1: number = 20 * t + 4 * (1 - Math.cos(t));
      assert.ok(Math.abs(p0 - expected0) <= refinementRadians, `rotor0@${t}: ${p0} vs ${expected0}`);
      assert.ok(Math.abs(p1 - expected1) <= refinementRadians, `rotor1@${t}: ${p1} vs ${expected1}`);
    }
  });

  test("returns undefined when the interval is nonpositive or unresolvable", (): void => {
    assert.equal(prepareRotorcraftArcPhase(0, [10], [10], () => [10]), undefined);
  });
});
