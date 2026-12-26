import type { AutoMovieGeometryHarmonicFieldOperations } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanLidPoint } from "./IHumanLidPoint";
import type { IHumanLidRig } from "./IHumanLidRig";
import type { IHumanLidSample } from "./IHumanLidSample";
import type { IHumanLidShift } from "./IHumanLidShift";
import { prepareHumanLidExterior } from "./prepareHumanLidExterior";

test("reuses identical 4-channel CG solves and recomputes on any load change including +0 vs -0", (): void => {
  // Vertex 0: inner boundary, vertex 1: free face vertex, vertex 2: outer boundary.
  const positions: number[] = [
    0.012, 0.002, 0,
    0.013, 0.004, 0,
    0.014, 0.006, 0,
  ];
  const side: IHumanLidRig.ISide = {
    eye: "rightEye",
    upper: "rightUpperLid",
    lower: "rightLowerLid",
    centre: [0, 0, 0],
    radius: (): number => 0.012,
    equator: 0.012,
    marginGap: 0.001,
    margins: undefined,
    contact: 30,
    vertices: [0, 1, 2],
    gaps: new Float64Array([0.001, 0.001, 0.001]),
  };
  const points: Map<number, IHumanLidPoint> = new Map([
    [0, { rest: [0.012, 0.002, 0], gap: 0.001, turn: [0, 0, 0], lift: 0 }],
  ]);
  const face: Map<number, IHumanLidPoint> = new Map([
    [1, { rest: [0.013, 0.004, 0], gap: 0.001, turn: [0, 0, 0], lift: 0 }],
  ]);

  let solve4Calls: number = 0;
  // Reusable scratch output to also verify caller does not alias buffers returned by field.solve.
  const scratch4: Float64Array = new Float64Array(4);
  const field: AutoMovieGeometryHarmonicFieldOperations.IHarmonicField = {
    vertices: [1],
    row: Int32Array.from([-1, 0, -1]),
    boundary: {
      row: Int32Array.from([0, 0]),
      vertex: Int32Array.from([0, 2]),
      weight: Float64Array.from([1, 1]),
    },
    unanchored: [],
    solve(load: Float64Array, channels: number): Float64Array {
      if (channels === 1) return Float64Array.from([0.5]);
      ++solve4Calls;
      for (let c: number = 0; c < channels; ++c) scratch4[c] = 0.5 * load[c]!;
      return scratch4;
    },
  };

  const exterior: ReturnType<typeof prepareHumanLidExterior> =
    prepareHumanLidExterior(side, positions, points, face, field);

  const makeSamples = (
    inner: AutoMovieVector3Tuple,
    outer: AutoMovieVector3Tuple,
  ): Map<number, IHumanLidSample> =>
    new Map<number, IHumanLidSample>([
      [0, { posed: [...inner], point: [...inner], gap: 0.001, upper: 0, lower: 0, conform: 0 }],
      [1, { posed: [0.013, 0.004, 0], point: [0.013, 0.004, 0], gap: 0.001, upper: 0, lower: 0, conform: 0 }],
      [2, { posed: [...outer], point: [...outer], gap: 0.001, upper: 0, lower: 0, conform: 0 }],
    ]);

  const carried: Map<number, IHumanLidShift> = new Map();

  // 1. Both inner and outer at rest => identical all-+0 loads => only 1 CG solve for the equal pair.
  const s1: Map<number, IHumanLidSample> = makeSamples([0.012, 0.002, 0], [0.014, 0.006, 0]);
  exterior.project(s1, side.radius, carried);
  assert.equal(solve4Calls, 1);

  // 2. Identical second call => 0 new solves and bit-for-bit identical result.
  const s2: Map<number, IHumanLidSample> = makeSamples([0.012, 0.002, 0], [0.014, 0.006, 0]);
  exterior.project(s2, side.radius, carried);
  assert.equal(solve4Calls, 1);
  for (let k: number = 0; k < 3; ++k)
    assert.ok(Object.is(s2.get(1)!.point[k], s1.get(1)!.point[k]));

  // 3. Simulate second closed pass: inner moves while outer stays identical => only inner re-solves (+1).
  const s3: Map<number, IHumanLidSample> = makeSamples([0.012, -0.001, 0], [0.014, 0.006, 0]);
  exterior.project(s3, side.radius, carried);
  assert.equal(solve4Calls, 2);

  // 4. Outer changes by one component => outer re-solves (+1), inner stays cached.
  const s4: Map<number, IHumanLidSample> = makeSamples([0.012, -0.001, 0], [0.014, 0.007, 0]);
  exterior.project(s4, side.radius, carried);
  assert.equal(solve4Calls, 3);

  // 5. Repeat exact s4 => 0 new solves, bit-identical output.
  const s5: Map<number, IHumanLidSample> = makeSamples([0.012, -0.001, 0], [0.014, 0.007, 0]);
  exterior.project(s5, side.radius, carried);
  assert.equal(solve4Calls, 3);
  for (let k: number = 0; k < 3; ++k)
    assert.ok(Object.is(s5.get(1)!.point[k], s4.get(1)!.point[k]));

  // 6. Verify extend() reuses identical outer load and recomputes when any component changes.
  const extZero: Map<number, AutoMovieVector3Tuple> = exterior.extend(new Map([[2, [0, 0, 0]]]));
  assert.equal(solve4Calls, 4);
  const extZeroRepeat: Map<number, AutoMovieVector3Tuple> = exterior.extend(new Map([[2, [0, 0, 0]]]));
  assert.equal(solve4Calls, 4);
  for (let k: number = 0; k < 3; ++k)
    assert.ok(Object.is(extZeroRepeat.get(1)![k], extZero.get(1)![k]));

  const extMoved: Map<number, AutoMovieVector3Tuple> = exterior.extend(new Map([[2, [0, 0.0005, 0]]]));
  assert.equal(solve4Calls, 5);
  assert.ok(!Object.is(extMoved.get(1)![1], extZero.get(1)![1]));

  // 7. Single tiny component perturbation (including signed-zero-adjacent -1e-18 vs +0) recomputes.
  const sTiny: Map<number, IHumanLidSample> = makeSamples([0.012, -0.001, 0], [0.014, 0.007, -1e-18]);
  exterior.project(sTiny, side.radius, carried);
  assert.equal(solve4Calls, 6);

  // 8. Verify no buffer aliasing when inner reuses outer's cached solution and outer solves a new load.
  const aliasA: Map<number, IHumanLidSample> = makeSamples([0.012, 0.002, 0], [0.014, 0.006, 0]);
  exterior.project(aliasA, side.radius, carried);
  const callsBeforeAlias: number = solve4Calls;
  const aliasB: Map<number, IHumanLidSample> = makeSamples([0.012, 0.002, 0], [0.014, 0.009, 0]);
  exterior.project(aliasB, side.radius, carried);
  assert.equal(solve4Calls, callsBeforeAlias + 1);
  // Compare against a fresh uncached instance for exact bit-for-bit parity.
  const fresh: ReturnType<typeof prepareHumanLidExterior> =
    prepareHumanLidExterior(side, positions, points, face, field);
  const refB: Map<number, IHumanLidSample> = makeSamples([0.012, 0.002, 0], [0.014, 0.009, 0]);
  fresh.project(refB, side.radius, carried);
  for (let k: number = 0; k < 3; ++k)
    assert.ok(Object.is(aliasB.get(1)!.point[k], refB.get(1)!.point[k]));
});
