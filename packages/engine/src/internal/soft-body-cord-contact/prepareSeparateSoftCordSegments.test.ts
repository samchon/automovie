import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ISoftCordBuffers } from "./ISoftCordBuffers";
import { prepareSeparateSoftCordSegments } from "./prepareSeparateSoftCordSegments";

/** Segment 0 along x at y = 0; segment 2 along z at y = 0.5, crossing it. */
function crossing(): ISoftCordBuffers {
  const points: number[] = [0, 0, 0, 2, 0, 0, 1, 0.5, -1, 1, 0.5, 1];
  return {
    position: Float64Array.from(points),
    predicted: Float64Array.from(points),
    inverseMass: Float64Array.from([1, 1, 1, 1]),
  };
}

test("splits the penetration depth evenly between equal segments", () => {
  const moment: ISoftCordBuffers = crossing();
  // Reach 1, gap 0.5: each closest point moves a quarter metre apart.
  assert.equal(prepareSeparateSoftCordSegments(1, 0)(moment, 0, 2), true);
  assert.deepEqual(
    Array.from(moment.predicted),
    [0, -0.25, 0, 2, -0.25, 0, 1, 0.75, -1, 1, 0.75, 1],
  );
});

test("moves only the free segment when the other is held", () => {
  const moment: ISoftCordBuffers = crossing();
  moment.inverseMass.set([0, 0, 1, 1]);
  assert.equal(prepareSeparateSoftCordSegments(1, 0)(moment, 0, 2), true);
  assert.deepEqual(
    Array.from(moment.predicted),
    [0, 0, 0, 2, 0, 0, 1, 1, -1, 1, 1, 1],
  );
});

test("reports no contact for segments beyond reach or coincident", () => {
  const moment: ISoftCordBuffers = crossing();
  assert.equal(prepareSeparateSoftCordSegments(0.5, 0)(moment, 0, 2), false);
  const touching: ISoftCordBuffers = crossing();
  touching.predicted.set([1, 0, -1, 1, 0, 1], 6);
  assert.equal(prepareSeparateSoftCordSegments(1, 0)(touching, 0, 2), false);
  assert.deepEqual(Array.from(moment.predicted), Array.from(moment.position));
});

test("removes a relative slide shorter than friction times depth", () => {
  const moment: ISoftCordBuffers = crossing();
  // Segment 2 travelled 0.1 m along x over the step.
  moment.position.set([0.9, 0.5, -1, 0.9, 0.5, 1], 6);
  assert.equal(prepareSeparateSoftCordSegments(1, 10)(moment, 0, 2), true);
  const p: Float64Array = moment.predicted;
  // The closest points now travel the same x: segment 0 by +0.05 from rest,
  // segment 2 by +0.05 from its start.
  assert.ok(nclose(p[0]! - 0, p[6]! - 0.9, 1e-15));
  assert.ok(nclose(p[0]!, 0.05, 1e-15));
  assert.ok(nclose(p[6]!, 0.95, 1e-15));
});
