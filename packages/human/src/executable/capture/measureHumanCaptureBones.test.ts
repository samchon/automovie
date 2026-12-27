import type { IAutoMovieModel, IAutoMovieResolvedBone } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { measureHumanCaptureBones } from "./measureHumanCaptureBones";
import { prepareHumanCapturePoses } from "./prepareHumanCapturePoses";

const position = { x: 0, y: 0, z: 0 };
const rotation = { x: 0, y: 0, z: 0, w: 1 };
const bones = ["hips", "spine"];
const model: IAutoMovieModel = {
  id: "pair", name: null, origin: "generated", asset: null, body: null, parts: [], materials: [],
  rig: {
    root: { position, rotation },
    rig: {
      type: "rig", id: "pair", links: bones.map((id) => ({ id, solids: [], mass: null })),
      joints: [{
        id: "spine", parent: "hips", child: "spine", frame: { position, rotation },
        motion: { type: "axes", axes: [] },
      }],
    },
  },
};

test("a shared support point extends both frames regardless of influence order", () => {
  const rest: IAutoMovieResolvedBone[] = bones.map((bone) => ({
    bone, localRotation: rotation, worldRotation: rotation, worldPosition: position,
  }));
  for (const slots of [[0, 1], [1, 0]]) {
    const measured = measureHumanCaptureBones({
      model, bodyMesh: {
        positions: [0.05, 0, 0], normals: null, uvs: null, indices: [],
        skin: {
          joints: bones, method: "dual-quaternion", influences: 2,
          boneIndices: slots, weights: [0.5, 0.5],
        },
      },
    }, rest);
    for (const name of bones) {
      const frame = measured.get(name)!;
      assert.equal(frame.corners.length, 8);
      assert.ok(frame.corners.every((p) => p.x === 0.05));
    }
  }
});

test("an inherited name never becomes a pose or starts touch compilation", () => {
  const pose = prepareHumanCapturePoses({ model }, () => assert.fail("unexpected touch"));
  for (const name of ["toString", "constructor", "__proto__"])
    assert.throws(() => pose(name), /No pose is named/);
  assert.equal(pose("neutral"), pose("neutral"));
});
