import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanSkinInstancePatch,
  IAutoMovieMesh,
  IAutoMovieMeshSkinCorrectives,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieHumanPreparedSkin } from "../../skeleton/skin/AutoMovieHumanPreparedSkin";
import { createHumanSkinInstance } from "../skin-rig/createHumanSkinInstance";
import { createHumanTubeConstruction } from "../test/skin-rig/createHumanTubeConstruction";
import { stateHumanValues } from "../test/skin-rig/stateHumanValues";
import type { IHumanAttachmentKeys } from "./IHumanAttachmentKeys";
import type { IHumanAttachmentPose } from "./IHumanAttachmentPose";
import { poseHumanAttachment } from "./poseHumanAttachment";
import { sampleHumanKeyPoses } from "./sampleHumanKeyPoses";

test("attachment poses keep the driven rows and probe without preparing unrelated folds", (): void => {
  const base: IAutoMovieHumanPreparedSkin = AutoMovieHumanPreparedSkin.prepare(createHumanTubeConstruction(1, { contact: false }));
  const body: IAutoMovieMesh = base.bodyMesh;
  const skin: NonNullable<IAutoMovieMesh["skin"]> = body.skin!;
  const probe: IAutoMovieMesh = {
    positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], indices: [0, 1, 2], normals: null, uvs: null,
    skin: { joints: ["jaw"], influences: 1, boneIndices: [0, 0, 0], weights: [1, 1, 1] },
  };
  const open: IAutoMovieHumanSkinInstancePatch ={ values: stateHumanValues({ jawOpen: 1 }) };
  const half: typeof open = { values: stateHumanValues({ jawOpen: 0.5 }) };
  const vertices: Int32Array = Int32Array.from(body.indices!.slice(0, 3));
  const target: number = vertices[0]!;
  const far: number = body.positions.length / 3 - 1;
  assert.ok(!vertices.includes(far));
  const bodyMesh: IAutoMovieMesh = {
    ...body,
    skin: { ...skin, correctives: undefined },
    // One shape over every row, one over the row that is read and the far one, and one far from it.
    targets: [{
      name: "sway", indices: null, normals: null,
      positions: Array.from({ length: body.positions.length }, (_: unknown, i: number): number => (i % 7) / 4096),
    }, {
      name: "away", indices: [far], positions: [0.5, 0, 0], normals: null,
    }, {
      name: "lift", indices: [target, far], positions: [0, 0.002, 0, 0.25, 0, 0], normals: null,
      weight: { factors: [{ coordinate: { of: "jawOpen" }, curve: {
        points: [{ source: 0, output: 0 }, { source: 1, output: 1 }],
      } }] },
    }],
  };
  const expected: ReturnType<typeof createHumanSkinInstance> = createHumanSkinInstance({
    ...base, bodyMesh, mouthMeshes: [{ name: "frame", material: "probe", bone: "head", mesh: probe }],
  }, undefined);
  const seen: boolean[] = [];
  try {
    assert.ok(expected.patch(open).success);
    for (const touches of [true, false]) {
      let prepared: boolean = false;
      const correctives: IAutoMovieMeshSkinCorrectives = {
        moved: touches ? [target] : [far],
        get folds(): IAutoMovieMeshSkinCorrectives["folds"] {
          prepared = true;
          return [];
        },
      };
      const source: IAutoMovieHumanPreparedSkin = { ...base, bodyMesh: { ...bodyMesh, skin: { ...skin, correctives } } };
      const keys: IHumanAttachmentKeys = sampleHumanKeyPoses(createHumanSkinInstance(source, undefined), [half, open, open]);
      assert.equal(keys.skin, source);
      assert.deepEqual(keys.lost, [JSON.stringify(half), JSON.stringify(open)]);
      const readers: ReturnType<typeof poseHumanAttachment> = poseHumanAttachment({ ...keys, vertices }, probe);
      assert.deepEqual([...readers.keys()], ["lift"]);
      const actual: IHumanAttachmentPose = readers.get("lift")!();
      assert.deepEqual([...actual.weights], [["sway", 0], ["away", 0], ["lift", 1]]);
      assert.deepEqual(actual.probe, expected.partPositions("frame"));
      for (const vertex of vertices) {
        const at: number = 3 * vertex;
        assert.deepEqual(actual.body.subarray(at, at + 3), expected.positions().subarray(at, at + 3));
      }
      seen.push(prepared);
    }
    assert.deepEqual(seen, [true, false]);
  } finally {
    expected.dispose();
  }
});
