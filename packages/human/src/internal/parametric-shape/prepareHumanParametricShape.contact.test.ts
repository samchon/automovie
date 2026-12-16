import assert from "node:assert/strict";
import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieMeshContact,
  IAutoMovieModelPart,
  IAutoMoviePose,
} from "@automovie/interface";
import {
  AutoMovieRenderPreparedModel,
  type IAutoMovieRenderModelInstance,
  type IAutoMovieRenderPreparedModel,
} from "@automovie/render";
import * as THREE from "three";
import { test } from "vitest";

import { AutoMovieHumanParametricShape as Shape } from "../../skeleton/body/AutoMovieHumanParametricShape";
import { prepareHumanSkinTube } from "../test/skin-rig/prepareHumanSkinTube";

test("keeps edited thigh contact through refusal, release and renewed contact", (): void => {
  const skin: IAutoMovieHumanPreparedSkin = prepareHumanSkinTube(true).skin;
  const body: IAutoMovieModelPart | undefined = skin.model.parts.find(
    (part: IAutoMovieModelPart): boolean =>
      part.geometry.type === "mesh" && part.geometry.mesh === skin.bodyMesh,
  );
  assert.ok(body);
  const id: string = body.id;
  const contact: IAutoMovieMeshContact = skin.bodyMesh.contact!;
  const thigh: number = contact.carriers.indexOf("leftUpperLeg");
  assert.ok(thigh >= 0);
  const indices: Uint32Array = Uint32Array.from(
    Array.from(contact.vertexRegions).flatMap(
      (region: number, i: number): number[] => region === thigh ? [i] : [],
    ),
  );
  assert.ok(indices.length > 0);
  const master: Shape.IInput["master"] = Shape.masterFromPreparedSkin(skin);
  const session: Shape.IEvaluator = Shape.prepare({
    master,
    modeBBasis: {
      vertexCount: master.positions.length / 3,
      entries: [{
        name: "thigh",
        indices,
        deltas: Float32Array.from({ length: 3 * indices.length },
          (_: unknown, i: number): number => i % 3 === 2 ? -0.002 : 0),
      }],
    },
  });
  const template: IAutoMovieRenderPreparedModel = AutoMovieRenderPreparedModel.prepare(skin.model);
  const live: IAutoMovieRenderModelInstance = template.instantiate(skin.jointAxes, skin.restFrames);
  const neutral: IAutoMoviePose = { skeleton: skin.model.skeleton!.id, root: null, joints: [] };
  const folded: IAutoMoviePose = {
    ...neutral,
    joints: [
      { bone: "leftUpperLeg", flexion: null, abduction: -15, twist: null },
      { bone: "rightUpperLeg", flexion: null, abduction: -15, twist: null },
    ],
  };
  function buffers(): Float32Array[] {
    const result: Float32Array[] = [];
    live.model.parts.get(id)!.traverse((piece: THREE.Object3D): void => {
      if (piece instanceof THREE.SkinnedMesh)
        for (const name of ["position", "normal"])
          result.push(Float32Array.from(piece.geometry.getAttribute(name).array));
    });
    return result;
  }
  function project(): Float32Array[] {
    let moved: number = 0;
    live.applyPose(folded, (_ms: number, _regions: number, vertices: number): void => {
      moved += vertices;
    });
    assert.ok(moved > 0);
    return buffers();
  }
  try {
    const edited: Shape.IFrame = session.evaluate({ modeB: { thigh: 1 } });
    live.applyShape({
      positions: new Map([[id, edited.positions]]),
      normals: new Map([[id, edited.normals]]),
      morphDeltas: new Map([[id, edited.morphDeltas!]]),
    });
    const revision: number = live.shapeRevision;
    const rest: Float32Array[] = buffers();
    const posed: Float32Array[] = project();
    assert.notDeepEqual(posed, rest);
    const candidate: Shape.IFrame = session.evaluate({ modeB: { thigh: -1 } });
    assert.throws(() => live.applyShape({
      positions: new Map([[id, candidate.positions]]),
      normals: new Map([[id, candidate.normals]]),
      restTransforms: {
        leftUpperLeg: {
          translation: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        },
      },
      morphDeltas: new Map([[id, [
        ...candidate.morphDeltas!,
        { name: "missing", indices: null, positions: candidate.positions, normals: null },
      ]]]),
    }), /missing morph target/);
    assert.equal(live.shapeRevision, revision);
    assert.deepEqual(buffers(), posed);
    live.applyPose(neutral);
    assert.deepEqual(buffers(), rest);
    assert.deepEqual(project(), posed);
  } finally {
    live.dispose();
    template.dispose(true);
  }
});
