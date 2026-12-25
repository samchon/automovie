import assert from "node:assert/strict";
import { test } from "vitest";

import type { IGltfAsset } from "./IGltfAsset";
import type { IGltfDrawn } from "./IGltfDrawn";
import type { IGltfGeometry } from "./IGltfGeometry";
import type { IGltfLevers } from "./IGltfLevers";
import type { IGltfNode } from "./IGltfNode";
import { measureGltfLevers } from "./measureGltfLevers";
import { shareSurfaceTolerance } from "./shareSurfaceTolerance";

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

test("shareSurfaceTolerance spends the whole bound and keeps a stated budget", (): void => {
  const levers: IGltfLevers = { ...none(), translation: 2, rotation: 4 };
  const shares = shareSurfaceTolerance({ budgets: [], surfaceTolerance: 0.5 }, levers);
  assert.deepEqual(shares, [
    { feature: "animation", metric: "position-m", maximum: 0.125, coverage: "sampled" },
    { feature: "animation", metric: "angle-rad", maximum: 0.0625, coverage: "sampled" },
  ]);
  const stated = { feature: "animation", metric: "angle-rad", maximum: 1, coverage: "sampled" } as const;
  assert.deepEqual(
    shareSurfaceTolerance({ budgets: [stated], surfaceTolerance: 0.5 }, levers),
    [stated, shares[0]],
  );
  assert.deepEqual(shareSurfaceTolerance({ budgets: [] }, levers), []);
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
