import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieRealizeConvexSupportLoft } from "@automovie/interface";

import { realize } from "./realize";

/** A 3 × 2 m box section from Y = 1 to 4 m, with constant support offsets. */
function prism(): IAutoMovieRealizeConvexSupportLoft.IInput {
  return {
    loft: {
      planes: [
        { id: "right", normal: [1, 0] },
        { id: "front", normal: [0, 1] },
        { id: "left", normal: [-1, 0] },
        { id: "back", normal: [0, -1] },
      ],
      spans: [
        {
          interval: { lowerY: 1, upperY: 4 },
          offsets: [
            [2, 2, 2, 2],
            [1, 1, 1, 1],
            [1, 1, 1, 1],
            [1, 1, 1, 1],
          ],
        },
      ],
    },
    topologyDomain: "prism",
    tolerance: 1e-6,
    maxPlanes: 4,
    maxEvents: 0,
    maxCells: 4,
    maxVertices: 16,
    minimumDirectionSine: 1e-6,
  };
}

describe("realize", () => {
  test("realizes the open four-face prism with its eight corners", () => {
    const realized = realize(prism());
    assert.ok(realized.success);
    const result = realized.value;
    assert.equal(result.mesh.indices!.length / 3, 8);
    assert.equal(result.mesh.physicalVertices!.sources.length, 8);
    assert.equal(result.intervals, 1);
    assert.equal(result.events, 0);
    for (const [axis, min, max] of [[0, -1, 2], [1, 1, 4], [2, -1, 1]] as const) {
      const values: number[] = Array.from(result.mesh.positions).filter(
        (_: number, index: number): boolean => index % 3 === axis,
      );
      assert.ok(Math.abs(Math.min(...values) - min) <= 1e-12);
      assert.ok(Math.abs(Math.max(...values) - max) <= 1e-12);
    }
  });

  test("carries the box through authored frames, lying down and round a bend", () => {
    const input = prism();
    input.maxCells = 100_000;
    input.maxVertices = 400_000;
    input.tolerance = 1e-3;
    // Lying along X: the section's X stands up and its Z stays.
    const lying = realize({
      ...input,
      frames: [0, 3].map((x) => ({ origin: [x, 0, 0], n: [-1, 0, 0], u: [0, -1, 0], v: [0, 0, 1] })),
    });
    assert.ok(lying.success);
    assert.equal(lying.value.mesh.indices!.length / 3, 8);
    for (const [axis, min, max] of [[0, 0, 3], [1, -2, 1], [2, -1, 1]] as const) {
      const values: number[] = Array.from(lying.value.mesh.positions).filter((_, index) => index % 3 === axis);
      assert.ok(Math.abs(Math.min(...values) - min) <= 1e-12);
      assert.ok(Math.abs(Math.max(...values) - max) <= 1e-12);
    }
    // A quarter bend of radius 5 about the axis at x = 5: a face at section x
    // lies 5 - x from the axis and its normal points along the radius.
    const bent = realize({
      ...input,
      frames: [
        { origin: [0, 0, 0], n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] },
        { origin: [5, 5, 0], n: [-1, 0, 0], u: [0, -1, 0], v: [0, 0, 1] },
      ],
    });
    assert.ok(bent.success);
    const { positions, normals, indices } = bent.value.mesh;
    for (let i: number = 0; i < positions.length; i += 3) {
      const radius: number = Math.hypot(positions[i]! - 5, positions[i + 1]!);
      assert.ok(Math.min(Math.abs(radius - 3), Math.abs(radius - 6)) <= 6 * 3e-4);
      const radial: number =
        ((positions[i]! - 5) * normals![i]! + positions[i + 1]! * normals![i + 1]!) / radius;
      assert.ok(Math.min(Math.abs(Math.abs(radial) - 1), Math.abs(radial)) <= 1e-2);
    }
    // Every triangle winds with the normals of its corners.
    for (let t: number = 0; t < indices!.length; t += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => positions.slice(3 * indices![t + k]!, 3 * indices![t + k]! + 3));
      const [e, f] = [b!, c!].map((q) => q.map((value, k) => value - a![k]!));
      const cross = [0, 1, 2].map((k) => e![(k + 1) % 3]! * f![(k + 2) % 3]! - e![(k + 2) % 3]! * f![(k + 1) % 3]!);
      assert.ok(cross.reduce((sum, value, k) => sum + value * normals![3 * indices![t]! + k]!, 0) > 0);
    }
  });

  test("refuses frames that miss a station, lose a right angle or fold the loft", () => {
    const level = { origin: [0, 0, 0], n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] } as const;
    const across = { origin: [1, 1, 0], n: [-1, 0, 0], u: [0, -1, 0], v: [0, 0, 1] } as const;
    const framed = (frames: readonly unknown[]): IAutoMovieRealizeConvexSupportLoft.IInput =>
      ({ ...prism(), maxCells: 100_000, maxVertices: 400_000, tolerance: 1e-3, frames }) as IAutoMovieRealizeConvexSupportLoft.IInput;
    refuses(framed([level]), /invalid-section-frames: one frame for each station/);
    refuses(framed([level, { ...across, u: [1, 0, 0] }]), /invalid-section-frames: three unit axes/);
    refuses(framed([level, { ...level, origin: [0, -1, 0] }]), /invalid-section-frames: each frame must lie ahead/);
    // The section reaches 2 m toward the axis of a bend of 1 m.
    refuses(framed([level, across]), /unresolved-support-stations:/);
  });

  test("refuses invalid controls, a blank domain and too few or too many planes", () => {
    for (const input of [
      { ...prism(), tolerance: 0 },
      { ...prism(), topologyDomain: "  " },
      { ...prism(), maxPlanes: 3 },
      { ...prism(), loft: { ...prism().loft, planes: prism().loft.planes.slice(0, 2) } },
      { ...prism(), loft: { ...prism().loft, spans: [] } },
    ])
      refuses(input, /invalid-support-loft:/);
  });

  test("refuses duplicate identities and normals without a direction", () => {
    const duplicate = prism();
    duplicate.loft.planes[1] = { id: "right", normal: [0, 1] };
    refuses(duplicate, /invalid-support-plane:/);
    const none = prism();
    none.loft.planes[1] = { id: "front", normal: [0, 0] };
    refuses(none, /invalid-support-plane:/);
  });

  test("keeps the plane of a normal of another length", () => {
    const scaled = prism();
    scaled.loft.planes[1] = { id: "front", normal: [0, 2] };
    scaled.loft.spans[0]!.offsets[1] = [2, 2, 2, 2];
    assert.deepEqual(realize(scaled), realize(prism()));
  });

  test("refuses normals that leave a half-plane of directions unbounded", () => {
    const open = prism();
    open.loft.planes = [
      { id: "a", normal: [1, 0] },
      { id: "b", normal: [Math.SQRT1_2, Math.SQRT1_2] },
      { id: "c", normal: [0, 1] },
    ];
    open.loft.spans[0]!.offsets = [[1, 1, 1, 1], [1, 1, 1, 1], [1, 1, 1, 1]];
    open.maxPlanes = 3;
    refuses(open, /unbounded-support-directions:/);
  });

  test("refuses unordered spans and mismatched shared endpoints", () => {
    const reversed = prism();
    reversed.loft.spans[0]!.interval = { lowerY: 4, upperY: 1 };
    refuses(reversed, /invalid-support-span:/);
    const broken = prism();
    broken.loft.spans.push({
      interval: { lowerY: 4, upperY: 5 },
      offsets: [
        [2.5, 2, 2, 2],
        [1, 1, 1, 1],
        [1, 1, 1, 1],
        [1, 1, 1, 1],
      ],
    });
    refuses(broken, /invalid-support-coefficients:/);
  });

  test("refuses an exhausted vertex budget without a partial mesh", () => {
    refuses({ ...prism(), maxVertices: 7 }, /support-vertex-budget-exhausted:/);
  });

  test("keeps the first lateral span when the second exceeds a work budget", () => {
    for (const [maxCells, path] of [[4, "$input.maxCells"], [8, "$input.maxVertices"]] as const) {
      const input = prism();
      input.loft.spans.push({
        interval: { lowerY: 4, upperY: 5 },
        offsets: input.loft.spans[0]!.offsets,
      });
      input.maxCells = maxCells;
      const result = realize(input);
      assert.ok(!result.success);
      assert.equal(result.errors[0]?.path, path);
      assert.equal(result.value?.intervals, 1);
      assert.equal(result.value?.mesh.indices!.length, 24);
      assert.equal(result.value?.mesh.physicalVertices!.sources.length, 8);
      assert.equal(result.value?.construction.length, 6);
    }
  });
});

function refuses(input: IAutoMovieRealizeConvexSupportLoft.IInput, reason: RegExp): void {
  const rejected = realize(input);
  assert.ok(!rejected.success);
  assert.equal(rejected.value, null);
  assert.match(rejected.errors[0]!.reason, reason);
}
