import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieHumanPreparedSkin } from "../../skeleton/skin/AutoMovieHumanPreparedSkin";
import { createHumanTubeConstruction } from "../test/skin-rig/createHumanTubeConstruction";
import { HUMAN_SKIN_ARCHIVE_LIMIT } from "./archive/HUMAN_SKIN_ARCHIVE_LIMIT";
import { attachRegisteredSkinTopology } from "./attachRegisteredSkinTopology";

test("publishing skin topology leaves the shared binding and archive unchanged", (): void => {
  const source: ReturnType<typeof createHumanTubeConstruction> = createHumanTubeConstruction(1, {
    contact: false,
    eyePieces: [{
      name: "eye.globe", joint: "rightEye", indices: [0, 1, 2],
      positions: [0.08, 1.58, 0.032, 0.09, 1.58, 0.032, 0.08, 1.59, 0.032],
    }],
    mouthPieces: [{
      name: "mouth.teeth.lower", joint: "jaw", material: "human.enamel", indices: [0, 1, 2],
      positions: [0.08, 1.5, 0, 0.09, 1.5, 0, 0.08, 1.51, 0],
    }],
  });
  const shared: ReturnType<typeof AutoMovieHumanPreparedSkin.prepare> = AutoMovieHumanPreparedSkin.prepare(source);
  const domain: string = "human.skin.row." + shared.revision + ".body";
  const alias: NonNullable<typeof shared.bodyMesh.physicalVertices> = { sources: [{ domain, id: 0 }], vertices: [0, null, 0] };
  shared.eyeMeshes[0]!.mesh.physicalVertices = alias;
  const identity: string = AutoMovieHumanPreparedSkin.identity(source);
  const encode: () => Uint8Array = (): Uint8Array => AutoMovieHumanPreparedSkin.encode(shared, identity, HUMAN_SKIN_ARCHIVE_LIMIT);
  const before: Uint8Array = encode();
  const drawn: ReturnType<typeof attachRegisteredSkinTopology> = attachRegisteredSkinTopology(shared);
  const rows: typeof alias = drawn.bodyMesh.physicalVertices!;
  assert.notEqual(rows.sources[0]!.domain, domain);
  // Every row is a point of its own, and one entry names them all.
  assert.deepEqual(rows.sources, [{ domain: rows.sources[0]!.domain, id: 0, count: rows.vertices.length }]);
  assert.deepEqual(rows.vertices, rows.vertices.map((_, v) => v));
  const eye: typeof alias = drawn.eyeMeshes[0]!.mesh.physicalVertices!;
  assert.deepEqual(eye.vertices, [0, 1, 0]);
  assert.deepEqual(eye.sources[0], alias.sources[0]);
  for (const { name, mesh } of [{ name: "body", mesh: drawn.bodyMesh }, ...drawn.eyeMeshes, ...drawn.mouthMeshes]) {
    const { geometry } = drawn.model.parts.find(({ id }: typeof drawn.model.parts[number]): boolean => id === name)!;
    assert.ok(geometry.type === "mesh" && geometry.mesh === mesh);
    assert.equal(mesh.physicalVertices!.vertices.length, mesh.positions.length / 3);
  }
  const after: Uint8Array = encode();
  assert.equal(after.length, before.length);
  assert.deepEqual(after, before);
  assert.equal(shared.bodyMesh.physicalVertices, undefined);
  assert.equal(shared.eyeMeshes[0]!.mesh.physicalVertices, alias);
  assert.equal(shared.mouthMeshes[0]!.mesh.physicalVertices, undefined);
  assert.equal(drawn.bodyMesh.positions, shared.bodyMesh.positions);
});
