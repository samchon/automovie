import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose, ulps } from "@automovie/config";
import type { IAutoMovieMesh, IAutoMovieModel, IAutoMovieModelContact, IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";

import { measureModelContacts } from "./measureModelContacts";

const QUADS: readonly (readonly number[])[] = [
  [0, 4, 6, 2],
  [1, 3, 7, 5],
  [0, 1, 5, 4],
  [2, 6, 7, 3],
  [0, 2, 3, 1],
  [4, 5, 7, 6],
];

/** The outward-wound box from `min` to `max`; corner bit k picks max on axis k. */
function box(min: IAutoMovieVector3, max: IAutoMovieVector3): IAutoMovieMesh {
  const positions: number[] = [];
  for (let corner: number = 0; corner < 8; ++corner) positions.push(corner & 1 ? max.x : min.x, corner & 2 ? max.y : min.y, corner & 4 ? max.z : min.z);
  return { positions, normals: null, uvs: null, indices: QUADS.flatMap(([a, b, c, d]): number[] => [a!, b!, c!, a!, c!, d!]), skin: null };
}

function part(id: string, geometry: IAutoMovieModelPart["geometry"], offset?: IAutoMovieVector3): IAutoMovieModelPart {
  return {
    id,
    name: id,
    material: "surface",
    geometry,
    attachedBone: null,
    transform: offset === undefined ? null : { translation: { ...offset }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
  };
}

const model = (parts: IAutoMovieModelPart[]): IAutoMovieModel => ({ id: "geometry", name: "geometry", origin: "imported", parts, materials: [], skeleton: null, body: null, asset: null });

const unit: IAutoMovieMesh = box({ x: 0, y: 0, z: 0 }, { x: 1, y: 1, z: 1 });
const a: IAutoMovieModelPart = part("a", { type: "mesh", mesh: unit });
const moved = (x: number): IAutoMovieModelPart => part("b", { type: "mesh", mesh: unit }, { x, y: 0, z: 0 });
const pair = (b: IAutoMovieModelPart): IAutoMovieModelContact => measureModelContacts(model([a, b]), { contact: 1e-6 })[0]!;
/** Whether a gap between faces is the stated one but for the rounding of places below 4 m. */
const close = (x: number, y: number): boolean => nclose(x, y, ulps(4, 8));

// Ported from the legacy host test_engine_geometry_model_contacts.
describe("measureModelContacts", () => {
  test("classifies cube pairs as apart, touching, crossing or contained with face gaps", () => {
    const apart: IAutoMovieModelContact = pair(moved(1.5));
    assert.ok(apart.relation === "apart" && close(apart.gap, 0.5) && apart.inside === 0 && apart.otherInside === 0, JSON.stringify(apart));
    const touching: IAutoMovieModelContact = pair(moved(1.0000005));
    assert.ok(touching.relation === "touching" && close(touching.gap, 5e-7), JSON.stringify(touching));
    // A box that leaves the cube by half through x = 1: its near face and half of its four side
    // faces are inside, and of the cube the face that it passes through.
    const leaving: IAutoMovieMesh = box({ x: 0.75, y: 0.25, z: 0.25 }, { x: 1.25, y: 0.75, z: 0.75 });
    const crossing: IAutoMovieModelContact = pair(part("b", { type: "mesh", mesh: leaving }));
    assert.deepEqual(crossing, { part: "a", other: "b", gap: 0, inside: 1 / 6, otherInside: 1 / 2, relation: "crossing" });
    const contained: IAutoMovieModelContact = pair(part("b", { type: "mesh", mesh: box({ x: 0.25, y: 0.25, z: 0.25 }, { x: 0.75, y: 0.75, z: 0.75 }) }));
    assert.ok(
      contained.relation === "contained" && contained.otherInside === 1 && contained.inside === 0 && close(contained.gap, 0.25),
      JSON.stringify(contained),
    );
  });

  test("realizes a primitive part and reports every pair in part order", () => {
    // A unit box centred at (2, 0.5, 0.5) has its near face at x = 1.5.
    const primitive: IAutoMovieModelContact = pair(part("b", { type: "primitive", shape: { type: "box", width: 1, height: 1, depth: 1 } }, { x: 2, y: 0.5, z: 0.5 }));
    assert.ok(primitive.relation === "apart" && close(primitive.gap, 0.5), JSON.stringify(primitive));
    const c: IAutoMovieModelPart = part("c", { type: "mesh", mesh: unit }, { x: 0, y: 3, z: 0 });
    assert.deepEqual(
      measureModelContacts(model([a, moved(1.5), c]), { contact: 1e-6 }).map((e: IAutoMovieModelContact): string[] => [e.part, e.other]),
      [
        ["a", "b"],
        ["a", "c"],
        ["b", "c"],
      ],
    );
  });

  test("refuses a negative contact distance and a part without triangles", () => {
    assert.throws(() => measureModelContacts(model([a, moved(1.5)]), { contact: -1 }), /nonnegative contact distance/);
    assert.throws(
      () => measureModelContacts(model([a, part("b", { type: "mesh", mesh: { positions: [], normals: null, uvs: null, indices: [], skin: null } })]), { contact: 0 }),
      /model contact part "b" has no triangle/,
    );
  });
});
