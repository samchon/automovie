import type { IAutoMovieImplicitRegion, IAutoMovieMesh } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_SKIN_ACCURACY } from "../skin-rig/HUMAN_SKIN_ACCURACY";
import { appendHumanContactFold } from "../test/skin-rig/appendHumanContactFold";
import { createHumanHingeRig } from "../test/skin-rig/createHumanHingeRig";
import { HUMAN_CONTACT_WORK } from "./HUMAN_CONTACT_WORK";
import type { IHumanContactFieldTask } from "./IHumanContactFieldTask";
import { prepareHumanImplicitContact } from "./prepareHumanImplicitContact";

// Evaluate the signed distance specified by IAutoMovieImplicitRegion in metres,
// before its compact support maps zero to 1/2.
function distance(field: IAutoMovieImplicitRegion, x: number, y: number, z: number): number {
  const { centres, alphas, betas } = field;
  let d: number = 0;
  for (let k: number = 0; k < alphas.length; ++k) {
    const i: number = k * 3;
    const a: number = x - centres[i]!;
    const b: number = y - centres[i + 1]!;
    const c: number = z - centres[i + 2]!;
    const r: number = Math.hypot(a, b, c);
    d += alphas[k]! * r ** 3 + 3 * r * (a * betas[i]! + b * betas[i + 1]! + c * betas[i + 2]!);
  }
  return d;
}

test("the fold closes both fields a twentieth of a segment from the hinge", () => {
  const mesh: IAutoMovieMesh = {
    positions: [], indices: [], normals: null, uvs: null,
    skin: { joints: [], method: "dual-quaternion", boneIndices: [], weights: [] },
  };
  const hinge = appendHumanContactFold(mesh, []).at.y;
  assert.equal(mesh.contact?.regions.length, 2);
  // Each segment is one metre. The last ring before either cap is
  // 1/8 m from the hinge, so the closest centres must be on the caps.
  for (const [side, field] of mesh.contact!.regions.entries()) {
    const direction = side === 0 ? -1 : 1;
    let nearest = Infinity;
    for (let i = 1; i < field.centres.length; i += 3)
      nearest = Math.min(nearest, direction * (field.centres[i]! - hinge));
    assert.ok(Math.abs(nearest - 1 / 20) <= HUMAN_SKIN_ACCURACY, `side ${side} at ${nearest} m`);
  }
});

test.each([16, 32, 128])("reuses a mirrored contact field on round tips with %i meridians", (slices): void => {
  const centre: number = 0.02;
  const radius: number = 0.008;
  const rings: number = 10;
  const half: number = rings * slices + 2;
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  const weights: number[] = [];
  const boneIndices: number[] = [];
  const partners = new Int32Array(2 * half);
  for (const side of [0, 1]) {
    const sign: number = side === 0 ? -1 : 1;
    function vertex(x: number, y: number, z: number): void {
      const v: number = positions.length / 3;
      positions.push(radius * x, radius * y, sign * (centre + radius * z));
      normals.push(x, y, sign * z);
      weights.push(1, 0, 0, 0);
      boneIndices.push(side, 0, 0, 0);
      partners[v] = v - sign * half;
    }
    const pole: number = side * half;
    vertex(0, 1, 0);
    for (let i: number = 0; i < rings; ++i) {
      const phi: number = Math.PI * (i + 1) / (rings + 1);
      for (let j: number = 0; j < slices; ++j) {
        const theta: number = 2 * Math.PI * j / slices;
        vertex(Math.sin(phi) * Math.cos(theta), Math.cos(phi), Math.sin(phi) * Math.sin(theta));
        const a: number = pole + 1 + i * slices + j;
        const b: number = pole + 1 + i * slices + (j + 1) % slices;
        const tri = (p: number, q: number, r: number): void => {
          if (sign > 0) indices.push(p, q, r);
          else indices.push(p, r, q);
        };
        if (i === 0) tri(pole, b, a);
        else {
          tri(a - slices, b - slices, a);
          tri(b - slices, b, a);
        }
        if (i === rings - 1) tri(pole + half - 1, a, b);
      }
    }
    vertex(0, -1, 0);
  }
  const joints = ["leftHand", "rightHand"];
  const rig = createHumanHingeRig("chest", { x: 1, y: 0, z: 0 },
    joints.map((link) => ({ link, parent: "chest", at: { x: 0, y: 0, z: 0 } })));
  let fits: number = 0;
  let centres: number = 0;
  function prepare(reuse: boolean, dense: boolean, supplied = false) {
    fits = centres = 0;
    const { contact, targets } = prepareHumanImplicitContact({
      mesh: { positions, normals, indices, uvs: null, skin: { method: "linear", joints, weights, boneIndices } },
      rig, coordinates: new Float64Array(positions.length), owners: ["hand"], lining: new Set(),
      accuracy: HUMAN_SKIN_ACCURACY, partners: reuse ? partners : undefined,
      divide(kind, shared) {
        assert.equal(kind, "contactField");
        const run = HUMAN_CONTACT_WORK.contactField(shared as Parameters<typeof HUMAN_CONTACT_WORK.contactField>[0]);
        return (items) => (items as readonly IHumanContactFieldTask[]).map((task) => {
          ++fits;
          const field = run(dense ? { ...task, samples: 150 } : task);
          assert.ok(field);
          centres += field.alphas.length;
          if (supplied) delete field.fit;
          return field;
        });
      },
    });
    assert.deepEqual(targets, []);
    assert.ok(contact);
    assert.deepEqual(contact.carriers, joints);
    assert.deepEqual(contact.pairs, [[0, 1]]);
    return contact;
  }
  const reference = prepare(false, true);
  assert.equal(fits, 2);
  assert.equal(centres, 300);
  const separate = prepare(false, false);
  assert.equal(fits, 2);
  const paired = prepare(true, false);
  assert.equal(fits, 1);
  // The dense solve depends on the number of centres. Its budget grows
  // at most with the square root of the sample count and caps at 64.
  assert.ok(centres >= 24 && centres <= Math.min(64, 2 * Math.ceil(Math.sqrt(half))), `${centres} centres`);
  assert.deepEqual(paired.vertexRegions, reference.vertexRegions);
  assert.equal(paired.regions[1]!.fit?.segment, null);
  assert.deepEqual(paired.regions[1]!.fit, separate.regions[1]!.fit);
  assert.notEqual(paired.regions[1]!.fit!.joined, paired.regions[0]!.fit!.joined);
  if (slices === 16) {
    const supplied = prepare(true, false, true);
    assert.equal(fits, 1);
    for (const field of supplied.regions) assert.ok(!Object.hasOwn(field, "fit"));
    assert.deepEqual(supplied.regions[1]!.centres, paired.regions[1]!.centres);
  }
  for (const [v, region] of paired.vertexRegions.entries()) {
    const x: number = positions[3 * v]!;
    const y: number = positions[3 * v + 1]!;
    const z: number = positions[3 * v + 2]!;
    const d: number = distance(paired.regions[region]!, x, y, z);
    const full: number = distance(reference.regions[region]!, x, y, z);
    assert.ok(Math.abs(d - distance(separate.regions[region]!, x, y, z)) < 1e-12);
    assert.ok(Math.abs(full) <= HUMAN_SKIN_ACCURACY);
    assert.ok(Math.abs(d) <= HUMAN_SKIN_ACCURACY, `vertex ${v}, distance ${1000 * d} mm`);
    assert.ok(Math.abs(d - full) <= HUMAN_SKIN_ACCURACY, `vertex ${v}, residual ${1000 * (d - full)} mm`);
  }
});
