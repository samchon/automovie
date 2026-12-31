import type {
  IAutoMovieCompilerMotion,
  IAutoMoviePlacedContinuity,
  IAutoMovieTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompiler } from "../../AutoMovieCompiler";
import { installMotion } from "./installMotion";

const measureContinuity = AutoMovieCompiler.statelessMotion().audit.inspection.continuity;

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

describe.each(["session", "stateless"])("%s placed continuity", (route) => {
  test("a cut or discontinuity never reads either observation", () => {
    using session = route === "session" ? new AutoMovieCompiler() : undefined;
    const { continuity } = (session?.motion ?? AutoMovieCompiler.statelessMotion()).audit.inspection;
    for (const boundary of ["cut", "discontinuity"] as const) {
      let reads = 0;
      const observation = { seconds: 0, transform: place(0) };
      const result = continuity({
        kind: "step", boundary, path: "scene.prop",
        get before() { ++reads; return observation; },
        get after() { ++reads; return observation; },
      });
      assert.deepEqual(result, { success: true, value: { type: "excluded" } });
      assert.equal(reads, 0);
    }
  });

  test("rejects non-finite translation, rotation, and scale and missing observations without silent pass", (): void => {
    using session = route === "session" ? new AutoMovieCompiler() : undefined;
    const { continuity } = (session?.motion ?? AutoMovieCompiler.statelessMotion()).audit.inspection;
    const invalidTransforms: readonly IAutoMovieTransform[] = [
      { ...place(0), translation: { x: NaN, y: 0, z: 0 } },
      { ...place(0), translation: { x: 0, y: Infinity, z: 0 } },
      { ...place(0), translation: { x: 0, y: 0, z: -Infinity } },
      { ...place(0), rotation: { x: 0, y: 0, z: 0, w: 0 } },
      { ...place(0), rotation: { x: NaN, y: 0, z: 0, w: 1 } },
      { ...place(0), rotation: { x: Infinity, y: 0, z: 0, w: 1 } },
      { ...place(0), rotation: { x: Number.MAX_VALUE, y: Number.MAX_VALUE, z: 0, w: 0 } },
      { ...place(0), scale: { x: 0, y: 1, z: 1 } },
      { ...place(0), scale: { x: 1, y: NaN, z: 1 } },
      { ...place(0), scale: { x: 1, y: 1, z: Infinity } },
    ];
    for (const transform of invalidTransforms) {
      const asTransform = continuity({
        kind: "transform",
        path: "scene.prop",
        observation: { kind: "present", transform },
      });
      assert.equal(asTransform.success, true);
      assert.equal(asTransform.value.type, "checked");
      assert.equal(asTransform.value.violations.length, 1);

      const asStep = continuity({
        kind: "step",
        path: "scene.prop",
        boundary: "continuous",
        before: { seconds: 1, transform },
        after: { seconds: 2, transform: place(0) },
        maxDistance: 1,
        maxAngle: 1,
      });
      assert.equal(asStep.success, false);
      assert.equal(asStep.value.type, "unsupported");
      assert.equal(asStep.errors.length, 1);
    }

    // Missing observation vs missing transform.
    const missingObs = continuity({
      kind: "transform",
      path: "scene.prop",
      observation: undefined,
    });
    assert.equal(missingObs.success, false);
    assert.equal(missingObs.value.type, "unsupported");

    const missingTransform = continuity({
      kind: "transform",
      path: "scene.prop",
      observation: { kind: "missing" },
    });
    assert.equal(missingTransform.success, true);
    assert.equal(missingTransform.value.type, "checked");
    assert.equal(missingTransform.value.violations.length, 1);

    // Reflected (negative) invertible scale remains valid.
    const reflected = continuity({
      kind: "transform",
      path: "scene.prop",
      observation: {
        kind: "present",
        transform: { ...place(0), scale: { x: -1, y: 1, z: 1 } },
      },
    });
    assert.equal(reflected.success, true);
    assert.equal(reflected.value.type, "checked");
    assert.equal(reflected.value.violations.length, 0);
  });

  test("excludes cuts and discontinuities with zero transform or distance reads", (): void => {
    using session = route === "session" ? new AutoMovieCompiler() : undefined;
    const { continuity } = (session?.motion ?? AutoMovieCompiler.statelessMotion()).audit.inspection;
    let reads: number = 0;
    const spyTransform = (): IAutoMovieTransform => ({
      get translation() {
        ++reads;
        return { x: 0, y: 0, z: 0 };
      },
      get rotation() {
        ++reads;
        return { x: 0, y: 0, z: 0, w: 1 };
      },
      get scale() {
        ++reads;
        return { x: 1, y: 1, z: 1 };
      },
    });
    for (const boundary of ["cut", "discontinuity"] as const) {
      reads = 0;
      const result = continuity({
        kind: "step",
        path: "scene.prop",
        boundary,
        before: { seconds: 1, transform: spyTransform() },
        after: { seconds: 2, transform: spyTransform() },
        maxDistance: 0.01,
        maxAngle: 0.01,
      });
      assert.equal(result.success, true);
      assert.equal(result.value.type, "excluded");
      assert.equal(reads, 0, `${boundary} must not inspect transforms or compute distances`);
    }
  });

  test("enforces positive-acceptance step bounds on overflow, NaN limits, and exact thresholds without double findings", (): void => {
    using session = route === "session" ? new AutoMovieCompiler() : undefined;
    const { continuity } = (session?.motion ?? AutoMovieCompiler.statelessMotion()).audit.inspection;
    for (const maxDistance of [10, Infinity]) {
      const overflowed = continuity({
        kind: "step",
        path: "scene.prop",
        boundary: "continuous",
        before: { seconds: 1, transform: place(1e308) },
        after: { seconds: 2, transform: place(-1e308) },
        maxDistance,
        maxAngle: 1,
      });
      assert.equal(overflowed.success, true);
      assert.equal(overflowed.value.type, "checked");
      assert.equal(overflowed.value.violations.length, 1);
      assert.equal(overflowed.value.violations[0]!.path, "scene.prop.distance");
    }

    const nanLimit = continuity({
      kind: "step",
      path: "scene.prop",
      boundary: "continuous",
      before: { seconds: 1, transform: place(0) },
      after: { seconds: 2, transform: place(0.5) },
      maxDistance: NaN,
      maxAngle: NaN,
    });
    assert.equal(nanLimit.success, true);
    assert.equal(nanLimit.value.type, "checked");
    assert.equal(nanLimit.value.violations.length, 2);

    // Only exceeded bounds produce a finding, once for each axis.
    const exact = continuity({
      kind: "step",
      path: "scene.prop",
      boundary: "continuous",
      before: { seconds: 1, transform: place(0) },
      after: { seconds: 2, transform: place(0.5) },
      maxDistance: 0.5,
      maxAngle: 0,
    });
    assert.equal(exact.success, true);
    assert.equal(exact.value.type, "checked");
    assert.equal(exact.value.violations.length, 0);

    const exceeded = continuity({
      kind: "step",
      path: "scene.prop",
      boundary: "continuous",
      before: { seconds: 1, transform: place(0) },
      after: {
        seconds: 2,
        transform: {
          translation: { x: 1.25, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
          scale: { x: 1, y: 1, z: 1 },
        },
      },
      maxDistance: 1,
      maxAngle: 1,
    });
    assert.equal(exceeded.success, true);
    assert.equal(exceeded.value.type, "checked");
    assert.equal(exceeded.value.violations.length, 2);
    assert.equal(exceeded.value.violations[0]!.path, "scene.prop.distance");
    assert.ok(Math.abs((exceeded.value.violations[0]!.overshoot ?? 0) - 0.25) < 1e-12);
    assert.equal(exceeded.value.violations[1]!.path, "scene.prop.angle");
    assert.ok(Math.abs((exceeded.value.violations[1]!.overshoot ?? 0) - (Math.PI / 2 - 1)) < 1e-12);

    // Custody checks.
    const held = continuity({
      kind: "custody",
      path: "scene.prop.holder",
      holder: "hand",
      allowed: ["hand", "table"],
    });
    assert.equal(held.success, true);
    assert.equal(held.value.type, "checked");
    assert.equal(held.value.violations.length, 0);

    const dropped = continuity({
      kind: "custody",
      path: "scene.prop.holder",
      holder: "floor",
      allowed: ["hand", "table"],
    });
    assert.equal(dropped.success, true);
    assert.equal(dropped.value.type, "checked");
    assert.equal(dropped.value.violations.length, 1);

    const unknownHolder = continuity({
      kind: "custody",
      path: "scene.prop.holder",
      holder: undefined,
      allowed: ["hand"],
    });
    assert.equal(unknownHolder.success, false);
    assert.equal(unknownHolder.value.type, "unsupported");
  });
});
