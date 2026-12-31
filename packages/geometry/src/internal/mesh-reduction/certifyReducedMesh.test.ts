import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { nclose } from "@automovie/config";

import { adjacentFloat64 } from "../binary64/binary64Operations/adjacentFloat64";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { countLeastUnits } from "../test/engine/countLeastUnits";
import { certifyReducedMesh } from "./certifyReducedMesh";
import { prepareReductionSource } from "./prepareReductionSource";

function buildDisjointTriangles(
  count: number,
  shift: number = 0,
): {
  readonly positions: number[];
  readonly sortedIndices: number[];
  readonly alternatingIndices: number[];
  readonly vertices: number[];
} {
  const positions: number[] = [];
  const faces: [number, number, number][] = [];
  for (let i: number = 0; i < count; ++i) {
    positions.push(
      4 * i, 0, shift,
      4 * i + 1, 0, shift,
      4 * i, 1, shift,
    );
    faces.push([3 * i, 3 * i + 1, 3 * i + 2]);
  }
  const sortedIndices: number[] = faces.flat();
  const alternatingIndices: number[] = faces.flatMap(
    (_, i: number): [number, number, number] =>
      faces[i % 2 ? count - (i + 1) / 2 : i / 2]!,
  );
  return { positions, sortedIndices, alternatingIndices, vertices: sortedIndices };
}

test("encloses the distances of slivers and subnormal faces within one step", (): void => {
  // The source face lies in a plane. The other one leans by 45 degrees on the same
  // edge, so its corner stands `width` over the first, and the first corner lies
  // width / sqrt(2) from the second.
  for (const [span, width] of [
    [1, powerOfTwo(-60)],
    // An area below the least normal number.
    [1, powerOfTwo(-1022) / 1024],
    // Every coordinate below the least normal number.
    [powerOfTwo(-1022) / 1024, powerOfTwo(-1022) / 8192],
  ] as const) {
    const positions: number[] = [
      0, 0, 0, span, 0, 0, span / 2, width, 0, span / 2, width, width,
    ];
    const certify = (error: number) =>
      certifyReducedMesh(positions, [0, 1, 2], [0, 1, 3], [0, 1, 2], error, new Uint8Array(4), 0, "sliver");
    const cert = certify(width);
    assert.equal(cert.reason, "certified");
    assert.equal(cert.reverseError, width);
    const twice = (value: number): bigint => 2n * countLeastUnits(value) * countLeastUnits(value);
    const square: bigint = countLeastUnits(width) * countLeastUnits(width);
    assert.ok(twice(cert.forwardError) >= square);
    assert.ok(twice(adjacentFloat64(cert.forwardError, false)) < square);
    assert.ok(nclose(cert.maxNormalAngleDegrees, 45, 1e-12));
    // One step less refuses the leaning corner alone.
    assert.equal(certify(adjacentFloat64(width, false)).reason, "reverse_uncertified");
    assert.equal(certify(adjacentFloat64(cert.forwardError, false)).reason, "forward_uncertified");
  }
});

describe("certifyReducedMesh BVH build and traversal counts", (): void => {
  test("skips BVH construction completely when face hints certify every triangle", (): void => {
    const count: number = 64;
    const { positions, sortedIndices, vertices } = buildDisjointTriangles(count);
    const locked: Uint8Array = new Uint8Array(3 * count);
    const builds = { source: 0, reduced: 0 };
    let nodeVisits: number = 0;
    let primitiveTests: number = 0;

    const cert = certifyReducedMesh(
      positions,
      sortedIndices,
      vertices,
      sortedIndices,
      0,
      locked,
      0,
      "ordered",
      undefined,
      {
        onTreeBuild(side): void {
          ++builds[side];
        },
        onNodeVisit(): void {
          ++nodeVisits;
        },
        onPrimitiveTest(): void {
          ++primitiveTests;
        },
      },
    );

    assert.equal(cert.certified, true);
    assert.equal(cert.twoSidedError, 0);
    // Matching face order certifies on the first hint without ever building a BVH.
    assert.deepEqual(builds, { source: 0, reduced: 0 });
    assert.equal(nodeVisits, 0);
    assert.equal(primitiveTests, 0);
  });

  test("builds each target BVH once on opposing face order and prunes visits well below N^2", (): void => {
    for (const count of [128, 256] as const) {
      const { positions, sortedIndices, alternatingIndices, vertices } =
        buildDisjointTriangles(count);
      const locked: Uint8Array = new Uint8Array(3 * count);
      const builds = { source: 0, reduced: 0 };
      const visits = { source: 0, reduced: 0 };
      const primTests = { source: 0, reduced: 0 };

      const cert = certifyReducedMesh(
        positions,
        alternatingIndices,
        vertices,
        sortedIndices,
        0,
        locked,
        0,
        `opposing-${count}`,
        undefined,
        {
          onTreeBuild(side): void {
            ++builds[side];
          },
          onNodeVisit(side): void {
            ++visits[side];
          },
          onPrimitiveTest(side): void {
            ++primTests[side];
          },
        },
      );

      assert.equal(cert.certified, true);
      assert.equal(cert.twoSidedError, 0);
      assert.deepEqual(builds, { source: 1, reduced: 1 });
      const log2N: number = Math.ceil(Math.log2(count));
      const visitBound: number = count * (2 * log2N + 4);
      const primBound: number = count * 8;
      assert.ok(
        visits.source <= visitBound && visits.reduced <= visitBound,
        `count=${count}: visits=${JSON.stringify(visits)} > ${visitBound}`,
      );
      assert.ok(
        primTests.source <= primBound && primTests.reduced <= primBound,
        `count=${count}: primTests=${JSON.stringify(primTests)} > ${primBound} (brute=${count * count})`,
      );
      assert.ok(primBound < count * count);
    }
  });

  test("reuses prepared source surface and BVH across retry certifications and preserves edit/undo parity", (): void => {
    const count: number = 128;
    const base = buildDisjointTriangles(count, 0);
    const locked: Uint8Array = new Uint8Array(3 * count);
    const prepared = prepareReductionSource(base.positions, base.alternatingIndices);
    const builds = { source: 0, reduced: 0 };
    const observe = {
      onTreeBuild(side: "source" | "reduced"): void {
        ++builds[side];
      },
    };

    // First certification builds source BVH once and reduced BVH once.
    const first = certifyReducedMesh(
      base.positions,
      base.alternatingIndices,
      base.vertices,
      base.sortedIndices,
      0,
      locked,
      0,
      "retry-0",
      prepared,
      observe,
    );
    assert.equal(first.certified, true);
    assert.deepEqual(builds, { source: 1, reduced: 1 });

    // Second certification against the same prepared source reuses the source BVH (0 rebuilds).
    const second = certifyReducedMesh(
      base.positions,
      base.alternatingIndices,
      base.vertices,
      base.sortedIndices,
      0,
      locked,
      0,
      "retry-0",
      prepared,
      observe,
    );
    assert.deepEqual(second, first);
    assert.deepEqual(builds, { source: 1, reduced: 2 });

    // Edit and undo match fresh unprepared certification identically.
    const edited = buildDisjointTriangles(count, 0.5);
    const editedCert = certifyReducedMesh(
      edited.positions,
      edited.alternatingIndices,
      edited.vertices,
      edited.sortedIndices,
      0,
      locked,
      0,
      "retry-edit",
    );
    assert.equal(editedCert.certified, true);
    assert.notEqual(editedCert.bounds.min.z, first.bounds.min.z);

    const restored = buildDisjointTriangles(count, 0);
    const restoredCert = certifyReducedMesh(
      restored.positions,
      restored.alternatingIndices,
      restored.vertices,
      restored.sortedIndices,
      0,
      locked,
      0,
      "retry-0",
    );
    assert.deepEqual(restoredCert, first);
  });
});
