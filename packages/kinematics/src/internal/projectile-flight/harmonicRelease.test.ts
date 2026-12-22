import { nclose, vclose } from "@automovie/config";
import { AutoMovieGeometryGravity as Gravity } from "@automovie/geometry";
import type { IAutoMovieCompilerHarmonicRelease as Swing } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { harmonicRelease } from "./harmonicRelease";

test("the rotated hip falls for one second from a vertical rest", () => {
  const g: number = Gravity.STANDARD;
  const input: Swing.IInput = {
    hips: { x: 1, y: 2, z: 3 },
    pivot: { x: 1, y: 2 + g, z: 3 },
    landingRotation: { x: 0, y: 1, z: 0, w: 0 },
    drop: g / 2, floorOffset: 0.1, settle: 0.25,
  };
  const result = harmonicRelease(input);
  assert.ok(result.success);
  // Length g sets the harmonic frequency to one radian per second.
  assert.ok(nclose(result.value.release, Math.PI / 2));
  assert.ok(nclose(result.value.air, 1));
  assert.ok(nclose(result.value.seconds, Math.PI / 2 + 1.25));
  assert.ok(vclose(result.value.landing, { x: 2, y: 0.1 - g / 2, z: 6 }));

  const lowPivot = harmonicRelease({ ...input, pivot: input.hips });
  assert.ok(!lowPivot.success);
  assert.equal(lowPivot.errors[0]?.kind, "range");
  assert.equal(lowPivot.errors[0]?.path, "pivot.y");
  assert.equal(lowPivot.errors[0]?.value, input.hips.y);
  assert.equal(lowPivot.errors[0]?.cause, "invalidInput");

  const negDrop = harmonicRelease({ ...input, drop: -1 });
  assert.ok(!negDrop.success);
  assert.equal(negDrop.errors[0]?.kind, "range");
  assert.equal(negDrop.errors[0]?.path, "drop");
  assert.equal(negDrop.errors[0]?.value, -1);
  assert.equal(negDrop.errors[0]?.cause, "invalidInput");

  const negSettle = harmonicRelease({ ...input, settle: -1 });
  assert.ok(!negSettle.success);
  assert.equal(negSettle.errors[0]?.kind, "range");
  assert.equal(negSettle.errors[0]?.path, "settle");
  assert.equal(negSettle.errors[0]?.value, -1);
  assert.equal(negSettle.errors[0]?.cause, "invalidInput");

  const badRot = harmonicRelease({ ...input, landingRotation: { x: 0, y: 0, z: 0, w: 0 } });
  assert.ok(!badRot.success);
  assert.equal(badRot.errors[0]?.path, "landingRotation");
  assert.equal(badRot.errors[0]?.cause, "invalidInput");

  // Own arithmetic overflow reports nonfinite rather than a type/input failure.
  const pivotOverflow = harmonicRelease({
    ...input,
    hips: { x: 0, y: -Number.MAX_VALUE, z: 3 },
    pivot: { x: 0, y: Number.MAX_VALUE, z: 3 },
  });
  assert.ok(!pivotOverflow.success);
  assert.equal(pivotOverflow.errors[0]?.cause, "nonfinite");

  const landingOverflow = harmonicRelease({
    ...input,
    drop: Number.MAX_VALUE,
    floorOffset: -Number.MAX_VALUE,
  });
  assert.ok(!landingOverflow.success);
  assert.equal(landingOverflow.errors[0]?.cause, "nonfinite");
});
