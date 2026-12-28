import type {
  IAutoMovieCompilerMotion,
  IAutoMoviePlacedContinuity,
  IAutoMovieTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompiler } from "../../AutoMovieCompiler";
import { installMotion } from "./installMotion";
import { measureContinuity } from "./measureContinuity";

const place = (x: number, half: number = 0): IAutoMovieTransform => ({
  translation: { x, y: 0, z: 0 },
  rotation: { x: 0, y: Math.sqrt(1 - (1 - half) * (1 - half)), z: 0, w: 1 - half },
  scale: { x: 1, y: 1, z: 1 },
});

test("a cut excludes a step", (): void => {
  assert.equal(
    measureContinuity({ kind: "step", boundary: "cut", path: "foot" }).value.type,
    "excluded",
  );
});

test("a holder that is not allowed is told, an allowed one is not, and an unseen one is not judged", (): void => {
  const holds = (
    allowed: readonly (string | null)[],
    holder?: string | null,
  ): IAutoMoviePlacedContinuity.IResult =>
    measureContinuity({
      kind: "custody",
      path: "prop",
      allowed,
      ...(holder === undefined ? {} : { holder }),
    });
  const found = (
    allowed: readonly (string | null)[],
    holder: string | null,
  ): number => {
    const { value } = holds(allowed, holder);
    assert.ok(value.type === "checked");
    return value.violations.length;
  };
  assert.equal(found([null], "a"), 1);
  assert.equal(found(["a"], null), 1);
  assert.equal(found(["a", null], "a"), 0);
  assert.equal(found(["a", null], null), 0);
  assert.equal(holds(["a"]).value.type, "unsupported");
});

test("a step is measured against its limits, and one that nobody saw is not judged", (): void => {
  const step = {
    kind: "step",
    boundary: "continuous",
    path: "foot",
    before: { seconds: 1, transform: place(0) },
  } as const;
  // Half of the turn has the cosine 0.5, so the turn is 120 degrees.
  const far = measureContinuity({
    ...step,
    after: { seconds: 2, transform: place(3, 0.5) },
    maxDistance: 2,
    maxAngle: 1,
  });
  assert.ok(far.value.type === "checked" && far.value.motion);
  assert.ok(Math.abs(far.value.motion.distance - 3) < 1e-12);
  assert.ok(Math.abs(far.value.motion.angle - (2 * Math.PI) / 3) < 1e-12);
  assert.deepEqual(
    far.value.violations.map(({ path }) => path),
    ["foot.distance", "foot.angle"],
  );
  assert.ok(Math.abs(far.value.violations[0]!.overshoot! - 1) < 1e-12);
  const near = measureContinuity({
    ...step,
    after: { seconds: 2, transform: place(3, 0.5) },
    maxDistance: 3.5,
    maxAngle: 2.5,
  });
  assert.ok(near.value.type === "checked");
  assert.deepEqual(near.value.violations, []);
  assert.equal(measureContinuity(step).value.type, "unsupported");
});

test("a session offers the continuity of placed things beside the measurements of physics", (): void => {
  const family: IAutoMovieCompilerMotion = installMotion()();
  const { inspection } = family.audit;
  assert.equal(inspection.continuity, measureContinuity);
  assert.ok(Object.isFrozen(family) && Object.isFrozen(inspection));
  using session = new AutoMovieCompiler();
  assert.equal(session.motion.audit.inspection.continuity, measureContinuity);
  assert.equal(typeof session.motion.audit.inspection.sweep, "function");
});
