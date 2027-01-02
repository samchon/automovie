import { nclose } from "@automovie/config";
import type { IAutoMovieModelPart, IAutoMovieRigLink, IAutoMovieRigSolid } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsRigMaking } from "../../services/AutoMovieKinematicsRigMaking";
import { modelSource } from "../test/modelSource";
import { modelDrawn } from "./modelDrawn";

const upright = { x: 0, y: 0, z: 0, w: 1 };
const still = { position: { x: 0, y: 0, z: 0 }, rotation: upright };

/** One triangle, drawn where it is written. */
function triangle(id: string, positions: number[], given: Partial<IAutoMovieModelPart> = {}): IAutoMovieModelPart {
  return {
    id, name: null, material: null, attachedBone: null, transform: null,
    geometry: { type: "mesh", mesh: { positions, normals: null, uvs: null, indices: [0, 1, 2], skin: null } },
    ...given,
  };
}

function link(id: string, ...solids: readonly IAutoMovieRigSolid[]): IAutoMovieRigLink {
  return { id, mass: null, solids };
}

const ball = (id: string, x: number): IAutoMovieRigSolid =>
  ({ kind: "sphere", id, material: "tin", radius: 1, transform: { ...still, position: { x, y: 0, z: 0 } } });
const drum: IAutoMovieRigSolid = { kind: "cylinder", id: "drum", material: "tin", radius: 1, halfLength: 2, transform: still };

describe("How far a link is drawn outside its solids", (): void => {
  test("is the distance of the farthest corner of a triangle from the nearest solid", (): void => {
    const source = modelSource({ fixedParts: ["skin"] });
    const drawing = [triangle("skin", [1.5, 0, 0, 0, 1.25, 0, 0, 0, 0.5])];
    const measure = (x: number) => AutoMovieKinematicsRigMaking.drawn({
      source, rig: { links: [link("root", ball("near", x), ball("away", 9))] },
      scene: { parts: drawing },
    });
    const first = measure(0);
    assert.ok(nclose(first.root!, 0.5, 0.001));
    assert.ok(nclose(measure(-1).root!, 1.5, 0.001));
    assert.deepEqual(measure(0), first);
    // 3 m beside the axis and 4 m above the end of a drum of the radius 1 m and the half length 2 m.
    const over = [triangle("skin", [4, 6, 0, 0, 0, 0, 0, 1, 0])];
    assert.ok(nclose(modelDrawn(source, [link("root", drum)], over).root!, 5, 0.001));
  });

  test("is measured where the part stands on its link, with its size", (): void => {
    const source = modelSource({ joints: [{
      id: "arm", kind: "hinge", parent: null, parts: ["skin"],
      rest: { translation: { x: 0, y: 7, z: 0 }, rotation: upright, scale: { x: 1, y: 1, z: 1 } },
      axes: [{ channel: "travel", direction: { x: 0, y: 1, z: 0 }, unit: "deg", range: [0, 90] }],
    }] });
    const drawing = [triangle("skin", [1, 0, 0, 0, 0, 0, 0, 0, 0.5], {
      transform: { translation: { x: 0, y: 7, z: 0 }, rotation: upright, scale: { x: 3, y: 1, z: 1 } },
    })];
    const far = modelDrawn(source, [link("root"), link("arm", ball("skin", 0))], drawing);
    assert.ok(nclose(far.arm!, 2, 0.001));
    assert.equal(far.root, 0);
  });

  test("is unknown without a solid, for a part of no link and for an unknown attached bone", (): void => {
    const drawing = [triangle("skin", [1, 0, 0, 0, 1, 0, 0, 0, 1])];
    assert.deepEqual(modelDrawn(modelSource({ fixedParts: ["skin"] }), [link("root")], drawing), {});
    assert.deepEqual(modelDrawn(modelSource({}), [link("root", ball("skin", 0))], drawing), {});
    const bent = [triangle("skin", [1, 0, 0, 0, 1, 0, 0, 0, 1], { attachedBone: "head" })];
    assert.deepEqual(modelDrawn(modelSource({ fixedParts: ["skin"] }), [link("root", ball("skin", 0))], bent), {});
  });

  test("measures bone-attached and skinned parts against their carrying links", (): void => {
    const source = modelSource({ joints: [{
      id: "arm", kind: "hinge", parent: null, parts: [],
      rest: { translation: { x: 0, y: 7, z: 0 }, rotation: upright, scale: { x: 1, y: 1, z: 1 } },
      axes: [{ channel: "travel", direction: { x: 0, y: 1, z: 0 }, unit: "deg", range: [0, 90] }],
    }] });
    const attached = [triangle("sleeve", [1.4, 0, 0, 0, 0.5, 0, 0, 0, 0.5], { attachedBone: "arm" })];
    const farAttached = modelDrawn(source, [link("root", ball("root", 0)), link("arm", ball("arm", 0))], attached);
    assert.ok(nclose(farAttached.arm!, 0.4, 0.001));
    assert.equal(farAttached.root, 0);

    const skinned: IAutoMovieModelPart = {
      id: "cover", name: null, material: null, attachedBone: null, transform: null,
      geometry: {
        type: "mesh",
        mesh: {
          // One triangle on root (0.3 m outside unit sphere) and one on arm at y = 7 (0.6 m outside unit sphere).
          positions: [1.3, 0, 0, 0, 0.5, 0, 0, 0, 0.5, 1.6, 7, 0, 0, 7.5, 0, 0, 7, 0.5],
          normals: null, uvs: null, indices: [0, 1, 2, 3, 4, 5],
          skin: {
            influences: 2,
            joints: ["root", "arm"],
            boneIndices: [0, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0],
            weights: [1, 0, 1, 0, 1, 0, 0.9, 0.1, 1, 0, 1, 0],
          },
        },
      },
    };
    const farSkinned = modelDrawn(source, [link("root", ball("root", 0)), link("arm", ball("arm", 0))], [skinned]);
    assert.ok(nclose(farSkinned.root!, 0.3, 0.001));
    assert.ok(nclose(farSkinned.arm!, 0.6, 0.001));
  });

  test("reuses coincident chart corners only within the current link placement and drawing", () => {
    const source = modelSource({ joints: [{
      id: "axle", kind: "hinge", parent: null, parts: [],
      rest: { translation: { x: 4, y: 0, z: 0 }, rotation: upright, scale: { x: 1, y: 1, z: 1 } },
      axes: [{ channel: "roll", direction: { x: 0, y: 1, z: 0 }, unit: "deg", range: [0, 90] }],
    }] });
    let probes = 0;
    let preparations = 0;
    let radius = 1;
    const links = [link("root"), link("axle", {
      kind: "cylinder", id: "shell", transform: still, material: "tin",
      halfLength: 2,
      get radius() {
        ++preparations;
        return radius;
      },
    })];
    const positions = [4, 0, 0, 5.25, 0, 0, 5.25, 1, 0, 4, 0, 0, 5.25, 1, 0, 4, 1, 0];
    function read(project: boolean, placement = source, count = false) {
      probes = 0;
      preparations = 0;
      const answer = AutoMovieKinematicsRigMaking.drawn({
        source: placement, rig: { links },
        scene: { parts: [{
          id: "sleeve", name: null, attachedBone: null, material: null,
          // The cylinder reads its radius once. The bind transform still runs per measured corner.
          transform: count ? {
            translation: still.position, rotation: upright,
            scale: { get x() { ++probes; return 1; }, y: 1, z: 1 },
          } : null,
          geometry: { type: "mesh", mesh: {
            positions, normals: null, indices: [0, 1, 2, 3, 4, 5],
            uvs: [0, 0, 0.5, 0, 0.5, 1, 0.5, 0, 1, 1, 0.5, 1],
            ...(project ? { physicalVertices: {
              sources: [{ domain: "sleeve", id: 0, count: 4 }],
              vertices: [0, 1, 2, 0, 2, 3],
            } } : {}),
            skin: {
              joints: ["axle"], influences: 1,
              weights: [1, 1, 1, 1, 1, 1], boneIndices: [0, 0, 0, 0, 0, 0],
            },
          } },
        }] },
      });
      assert.equal(preparations, 1);
      return { answer, probes };
    }
    function check(excess: number, limit: number) {
      const full = read(false, source, true);
      const reduced = read(true, source, true);
      assert.deepEqual(read(false).answer, full.answer);
      assert.deepEqual(read(true).answer, reduced.answer);
      assert.deepEqual(full.answer, { root: 0, axle: excess });
      assert.deepEqual(reduced.answer, full.answer);
      assert.equal(full.probes, 6);
      assert.equal(reduced.probes, limit);
      assert.ok(reduced.probes <= limit);
    }
    check(0.25, 4);
    const shifted = modelSource({ joints: [{
      id: "axle", kind: "hinge", parent: null, parts: [],
      rest: { translation: { x: 3.5, y: 0, z: 0 }, rotation: upright, scale: { x: 1, y: 1, z: 1 } },
      axes: [{ channel: "roll", direction: { x: 0, y: 1, z: 0 }, unit: "deg", range: [0, 90] }],
    }] });
    assert.deepEqual(read(true, shifted).answer, { root: 0, axle: 0.75 });
    assert.deepEqual(read(false, shifted).answer, read(true, shifted).answer);
    check(0.25, 4);
    radius = 0.75;
    check(0.5, 4);
    positions[12] = 5.25 + 2 ** -50;
    check(0.5 + 2 ** -50, 5);
    positions[12] = 5.25;
    radius = 1;
    check(0.25, 4);
  });
});
