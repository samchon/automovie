import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieMesh } from "@automovie/interface";

import { createMeshPhysicalPartitionMatcher } from "./createMeshPhysicalPartitionMatcher";

test("accepts translated geometry and renumbered source rows with the same meaning", (): void => {
  const source: IAutoMovieMesh = panel();
  const matches: (candidate: IAutoMovieMesh) => boolean =
    createMeshPhysicalPartitionMatcher(source);
  const candidate: IAutoMovieMesh = panel();
  const metadata = candidate.physicalVertices!;
  metadata.sources.reverse();
  metadata.vertices = [3, 2, 1, 0];
  for (let i: number = 0; i < candidate.positions.length; i += 3)
    candidate.positions[i] = candidate.positions[i]! + 10;
  assert.equal(matches(candidate), true);

  source.physicalVertices!.sources[0]!.domain = "another-patch";
  assert.equal(matches(source), false);
  assert.equal(matches(candidate), true);
});

test("rejects changed connectivity and newly collapsed faces independently", (): void => {
  const matches: (candidate: IAutoMovieMesh) => boolean =
    createMeshPhysicalPartitionMatcher(panel());
  const rewired: IAutoMovieMesh = panel();
  rewired.indices = [0, 1, 3, 0, 3, 2];
  assert.equal(matches(rewired), false);

  const collapsed: IAutoMovieMesh = panel();
  // The corners keep different explicit sources while vertex two moves onto zero.
  for (const at of [6, 7, 8]) collapsed.positions[at] = 0;
  assert.equal(matches(collapsed), false);
  const reopens: (candidate: IAutoMovieMesh) => boolean =
    createMeshPhysicalPartitionMatcher(collapsed);
  assert.equal(reopens(panel()), false);
});

test("rejects separated source aliases and malformed candidate indices", (): void => {
  const source: IAutoMovieMesh = panel();
  source.positions = [...source.positions, 0, 0, 0];
  source.physicalVertices!.vertices.push(0);
  const matches: (candidate: IAutoMovieMesh) => boolean =
    createMeshPhysicalPartitionMatcher(source);
  assert.equal(matches(source), true);

  const separated: IAutoMovieMesh = {
    ...source,
    positions: [...source.positions.slice(0, -3), 1, 0, 0],
  };
  assert.equal(matches(separated), false);
  assert.throws(
    () => createMeshPhysicalPartitionMatcher(separated),
    /aliases stand at different points/,
  );
  assert.equal(matches({ ...source, indices: [0, 1, 99] }), false);
});

function panel(): IAutoMovieMesh {
  return {
    positions: [0, 0, 0, 2, 0, 0, 0, 2, 0, 2, 2, 0],
    indices: [0, 1, 2, 1, 3, 2],
    normals: null,
    uvs: null,
    skin: null,
    physicalVertices: {
      sources: [0, 1, 2, 3].map((id: number) => ({ domain: "patch", id })),
      vertices: [0, 1, 2, 3],
    },
  };
}
