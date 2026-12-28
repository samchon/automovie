import assert from "node:assert/strict";
import { test } from "vitest";

import type { IGltfAsset } from "./IGltfAsset";
import type { IGltfDrawn } from "./IGltfDrawn";
import type { IGltfGeometry } from "./IGltfGeometry";
import type { IGltfLevers } from "./IGltfLevers";
import type { IGltfNode } from "./IGltfNode";
import { measureGltfLevers } from "./measureGltfLevers";

/** A root, a joint one metre on and another two metres on, with a surface at the end. */
const NODES: readonly IGltfNode[] = [
  { children: [1] },
  { translation: [0, 1, 0], children: [2] },
  { translation: [2, 0, 0], children: [3] },
  { mesh: 0 },
];

test("measureGltfLevers adds the distances from each moving frame along a chain", (): void => {
  const geometry: IGltfGeometry = surface([0, 0, 0.5]);
  const drawn: readonly IGltfDrawn[] = [{ node: 3, geometry }];
  assert.deepEqual(measureGltfLevers(asset(NODES), drawn, []), none());
  assert.deepEqual(
    measureGltfLevers(asset(NODES), drawn, [
      { node: 1, path: "rotation" },
      { node: 2, path: "rotation" },
      { node: 0, path: "translation" },
    ]),
    { ...none(), rotation: 2.5 + 0.5, translation: 1 },
  );
  // A scale above the joints lengthens what follows it.
  const doubled: readonly IGltfNode[] = [{ ...NODES[0]!, scale: [2, 2, 2] }, ...NODES.slice(1)];
  assert.deepEqual(
    measureGltfLevers(asset(doubled), drawn, [{ node: 1, path: "rotation" }]),
    { ...none(), rotation: 5 },
  );
});

test("measureGltfLevers takes a skinned vertex at each joint that moves it", (): void => {
  const geometry: IGltfGeometry = {
    ...surface([2, 1, 0.25]),
    influences: {
      indices: [Uint8Array.of(0, 1, 0, 0)],
      weights: [Float32Array.of(0.5, 0.5, 0, 0)],
    } as unknown as IGltfGeometry["influences"],
  };
  const inverse: Float32Array = Float32Array.from([
    ...[1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, -1, 0, 1],
    ...[1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -2, -1, 0, 1],
  ]);
  const levers: IGltfLevers = measureGltfLevers(
    asset([...NODES.slice(0, 2), { translation: [2, 0, 0] }, { mesh: 0 }], [0, 3]),
    [{ node: 3, geometry, skin: { joints: [1, 2], inverse } }],
    [{ node: 1, path: "rotation" }],
  );
  assert.deepEqual(levers, { ...none(), rotation: 2.25 });
});

test("measureGltfLevers adds the targets that move one vertex", (): void => {
  const geometry: IGltfGeometry = {
    ...surface([0, 0, 0, 1, 0, 0]),
    source: {
      targets: [
        { name: "a", indices: null, normals: null, positions: [0, 1, 0, 0, 2, 0] },
        { name: "b", indices: [1], normals: null, positions: [3, 0, 0] },
      ],
    } as unknown as IGltfGeometry["source"],
  };
  assert.deepEqual(
    measureGltfLevers(asset([{ mesh: 0 }]), [{ node: 0, geometry }], [{ node: 0, path: "weights" }]),
    { ...none(), weights: 5 },
  );
});

test("measureGltfLevers walks the vertices of a surface once for all of its copies", (): void => {
  let reads: number = 0;
  const geometry: IGltfGeometry = {
    ...surface([3, 4, 0]),
    influences: { indices: [Uint8Array.of(0, 0, 0, 0)], weights: [Float32Array.of(1, 0, 0, 0)] },
    get positions(): Float32Array {
      ++reads;
      return Float32Array.of(3, 4, 0);
    },
  } as unknown as IGltfGeometry;
  const nodes: readonly IGltfNode[] = [1, 2, 3].map((x: number): IGltfNode => ({ translation: [x, 0, 0], mesh: 0 }));
  const flat: IGltfAsset = asset(nodes, [0, 1, 2]);
  const turning = nodes.map((_: IGltfNode, node: number) => ({ node, path: "rotation" as const }));
  const rigid: IGltfLevers = measureGltfLevers(flat, nodes.map((_, node): IGltfDrawn => ({ node, geometry })), turning);
  assert.deepEqual(rigid, { ...none(), rotation: 5 });
  assert.equal(reads, 1);
  const bind = (shift: number): Float32Array =>
    Float32Array.of(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, shift, 0, 0, 1);
  const inverse: Float32Array = bind(0);
  const worn = (binds: readonly Float32Array[]): IGltfLevers =>
    measureGltfLevers(flat, binds.map((own, node): IGltfDrawn => ({
      node, geometry, skin: { joints: [node], inverse: own },
    })), turning);
  reads = 0;
  assert.deepEqual(worn([inverse, inverse, inverse]), { ...none(), rotation: 5 });
  assert.equal(reads, 1);
  // Other binds may put the same vertices elsewhere, so they are walked again.
  reads = 0;
  assert.deepEqual(worn([bind(-3), bind(-3)]), { ...none(), rotation: 4 });
  assert.equal(reads, 2);
});

test("measureGltfLevers reads each skinned vertex position once across all joint influences", (): void => {
  let elementReads: number = 0;
  const positions: Float32Array = new Proxy(Float32Array.of(2, 1, 0.25, 0, 0, 0), {
    get(target: Float32Array, prop: string | symbol): unknown {
      if (typeof prop === "string" && /^\d+$/u.test(prop)) ++elementReads;
      return Reflect.get(target, prop);
    },
  });
  const geometry: IGltfGeometry = {
    ...surface([2, 1, 0.25, 0, 0, 0]),
    positions,
    influences: {
      indices: [Uint8Array.of(0, 1, 0, 1, 0, 0, 0, 0)],
      weights: [Float32Array.of(0.25, 0.25, 0.25, 0.25, 0, 0, 0, 0)],
    } as unknown as IGltfGeometry["influences"],
  };
  const inverse: Float32Array = Float32Array.from([
    ...[1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, -1, 0, 1],
    ...[1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -2, -1, 0, 1],
  ]);
  const levers: IGltfLevers = measureGltfLevers(
    asset([...NODES.slice(0, 2), { translation: [2, 0, 0] }, { mesh: 0 }], [0, 3]),
    [{ node: 3, geometry, skin: { joints: [1, 2], inverse } }],
    [{ node: 1, path: "rotation" }],
  );
  assert.deepEqual(levers, { ...none(), rotation: 2.25 });
  // Vertex 0 has 4 positive influences (3 coordinate reads once); vertex 1 has 0 positive influences (0 reads).
  assert.equal(elementReads, 3);
});

function none(): IGltfLevers {
  return { translation: 0, rotation: 0, scale: 0, weights: 0 };
}

function asset(nodes: readonly IGltfNode[], roots: readonly number[] = [0]): IGltfAsset {
  return { nodes, roots } as unknown as IGltfAsset;
}

function surface(positions: readonly number[]): IGltfGeometry {
  return { positions: Float32Array.from(positions), source: {} } as unknown as IGltfGeometry;
}
