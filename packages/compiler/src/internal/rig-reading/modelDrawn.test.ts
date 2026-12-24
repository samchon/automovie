import { nclose } from "@automovie/config";
import type { IAutoMovieModelPart, IAutoMovieRigLink, IAutoMovieRigSolid } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { modelSource } from "../test/modelSource";
import { layDrawn } from "./layDrawn";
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
    assert.ok(nclose(modelDrawn(source, [link("root", ball("near", 0), ball("away", 9))], drawing).root!, 0.5, 0.001));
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
    assert.deepEqual(layDrawn([link("root"), link("arm")], { arm: 2 }).map((one) => one.drawn), [undefined, 2]);
  });

  test("is unknown without a solid, for a part of no link and for a surface that bends", (): void => {
    const drawing = [triangle("skin", [1, 0, 0, 0, 1, 0, 0, 0, 1])];
    assert.deepEqual(modelDrawn(modelSource({ fixedParts: ["skin"] }), [link("root")], drawing), {});
    assert.deepEqual(modelDrawn(modelSource({}), [link("root", ball("skin", 0))], drawing), {});
    const bent = [triangle("skin", [1, 0, 0, 0, 1, 0, 0, 0, 1], { attachedBone: "head" })];
    assert.deepEqual(modelDrawn(modelSource({ fixedParts: ["skin"] }), [link("root", ball("skin", 0))], bent), {});
  });
});
