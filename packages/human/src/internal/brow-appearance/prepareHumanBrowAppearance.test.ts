import assert from "node:assert/strict";
import { test } from "vitest";

import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanAppearance,
  IAutoMovieHumanPreparedSkinEye,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import type { IHumanBrowBinding } from "./IHumanBrowBinding";
import type { IHumanBrowProfile } from "./IHumanBrowProfile";
import type { IHumanBrowSkin } from "./IHumanBrowSkin";
import { prepareHumanBrowAppearance } from "./prepareHumanBrowAppearance";

/** Two tent sections with known crests and independent diamond-shaped lid ports. */
function fixture(spacing: number = 20, rise: number = 0, extension: number = 0): IHumanBrowSkin {
  const positions: number[] = [];
  const indices: number[] = [];
  const coordinates: number[] = [];
  const eyeMeshes: IAutoMovieHumanPreparedSkinEye[] = [];
  const restBones: IAutoMovieResolvedBone[] = [];
  const owners: string[] = ["trunk", "eye.pocket", "eyelid.eye.pocket",
    "eye.pocket.mirror", "eyelid.eye.pocket.mirror"];
  function vertex(owner: number, x: number, y: number, z: number): number {
    coordinates.push(owner, 0, 0);
    return positions.push(x / 1000, y / 1000, z / 1000) / 3 - 1;
  }
  for (const sign of [-1, 1]) {
    const eye: "leftEye" | "rightEye" = sign === 1 ? "rightEye" : "leftEye";
    const centre: number = sign * spacing;
    const owner: number = sign === 1 ? 1 : 3;
    const crest: number = sign === 1 ? 22 : 22 + rise;
    restBones.push({
      bone: eye,
      worldPosition: { x: 0, y: 0, z: centre / 1000 },
      localRotation: { x: 0, y: 0, z: 0, w: 1 },
      worldRotation: { x: 0, y: 0, z: 0, w: 1 },
    });
    eyeMeshes.push({
      name: eye, bone: eye,
      mesh: { positions: [0, 0.012, 0], normals: null, uvs: null, indices: null, skin: null },
    });
    const port: number = vertex(owner + 1, 15, 6, centre);
    const loop: number[] = [
      vertex(owner, 10, 0, centre - 10), vertex(owner, 10, 4, centre),
      vertex(owner, 10, 0, centre + 10), vertex(owner, 10, -4, centre),
    ];
    for (let i: number = 0; i < loop.length; ++i)
      indices.push(loop[i]!, loop[(i + 1) % loop.length]!, port);
    const edge: number = 10 + extension;
    const stride: number = 2 * edge + 1;
    for (let y: number = 13; y <= 32; ++y)
      for (let z: number = -edge; z <= edge; ++z) {
        const k: number = vertex(0, 20 - Math.abs(y - crest), y, centre + z);
        if (y !== 13 && z !== -edge)
          indices.push(k - stride - 1, k - 1, k, k - stride - 1, k, k - stride);
      }
  }
  return {
    revision: "tent",
    bodyMesh: { positions, indices, normals: null, uvs: null, skin: null },
    coordinates: Float64Array.from(coordinates), owners, eyeMeshes, restBones,
  };
}

function pair(): IAutoMovieHumanAppearance["browPair"] {
  return { left: { color: "red" }, right: { color: "black" } };
}

function peak(paint: IHumanBrowBinding): number {
  return paint.coverage.indexOf(Math.max(...paint.coverage));
}

test("a generated forehead and one-chart lids carry the same brows as the native head", (): void => {
  const native: IHumanBrowSkin = fixture();
  // Owners 1 and 3 are the linings and 2 and 4 their strips. The generated
  // lids keep both on one chart and tell them apart by station.
  const coordinates: Float64Array = native.coordinates.slice();
  for (let i: number = 0; i < coordinates.length; i += 3) {
    const owner: number = coordinates[i]!;
    if (owner === 0) continue;
    coordinates[i] = owner > 2 ? 2 : 3;
    coordinates[i + 1] = owner % 2 === 1 ? 0.75 : 0.5;
  }
  const stations: { readonly anterior: number; readonly posterior: number } = { anterior: 0.25, posterior: 0.75 };
  const skin: IHumanBrowSkin = {
    ...native, coordinates,
    owners: ["head.mass", "trunk", "eye.left", "eye.right"],
    lidMargins: { "eye.left": stations, "eye.right": stations },
  };
  const expected: readonly IHumanBrowBinding[] = prepareHumanBrowAppearance(native)(pair());
  const actual: readonly IHumanBrowBinding[] = prepareHumanBrowAppearance(skin)(pair());
  assert.equal(actual.length, 2);
  for (const [index, paint] of actual.entries()) {
    assert.equal(paint.side, expected[index]!.side);
    assert.deepEqual(paint.vertices, expected[index]!.vertices);
    assert.deepEqual(paint.coverage, expected[index]!.coverage);
  }
  const { lidMargins, ...bare }: IHumanBrowSkin = skin;
  assert.ok(lidMargins !== undefined);
  assert.throws((): void => { prepareHumanBrowAppearance(bare)(pair()); }, /canthi/u);
});

test("tint, density and thickness invalidate only their own side and dependencies", (): void => {
  const profile: IHumanBrowProfile = { margins: 0, ridges: 0, fields: 0, masks: 0 };
  const skin: IHumanBrowSkin = fixture();
  const paint: ReturnType<typeof prepareHumanBrowAppearance> = prepareHumanBrowAppearance(skin, profile);
  const input: ReturnType<typeof pair> = pair();
  assert.equal(paint().length, 0);
  input.left.density = input.right.density = 0;
  assert.equal(paint(input).length, 0);
  assert.deepEqual(profile, { margins: 0, ridges: 0, fields: 0, masks: 0 });
  const original: readonly IHumanBrowBinding[] = paint(pair());
  const left: IHumanBrowBinding = original[0]!;
  const right: IHumanBrowBinding = original[1]!;
  assert.equal(left.bodyMesh, skin.bodyMesh);
  assert.equal(right.bodyMesh, skin.bodyMesh);
  assert.notEqual(left.bodyMesh, fixture().bodyMesh);
  assert.equal(left.coverage[peak(left)], Math.fround(0.85));
  assert.equal(right.coverage[peak(right)], Math.fround(0.85));
  assert.deepEqual(profile, { margins: 1, ridges: 2, fields: 2, masks: 2 });
  const edit: ReturnType<typeof pair> = pair();
  edit.left.color = "gray";
  const recolored: readonly IHumanBrowBinding[] = paint(edit);
  assert.equal(recolored[0]!.color, "gray");
  assert.equal(recolored[0]!.vertices, left.vertices);
  assert.equal(recolored[0]!.coverage, left.coverage);
  assert.equal(recolored[0]!.direction, left.direction);
  assert.equal(recolored[1], right);
  edit.left.density = 0.5;
  const thin: IHumanBrowBinding = paint(edit)[0]!;
  assert.equal(thin.vertices, left.vertices);
  assert.equal(thin.coverage[peak(thin)], 0.5);
  assert.equal(thin.direction, left.direction);
  edit.left.thickness = 2;
  const wide: IHumanBrowBinding = paint(edit)[0]!;
  assert.ok(wide.vertices.length > thin.vertices.length);
  edit.left.thickness = 0.3;
  const narrow: IHumanBrowBinding = paint(edit)[0]!;
  assert.ok(narrow.vertices.length < thin.vertices.length);
  assert.equal(paint(edit)[1], right);
  assert.deepEqual(profile, { margins: 1, ridges: 2, fields: 4, masks: 5 });
  edit.left.density = 0;
  assert.equal(paint(edit)[0], right);
  assert.equal(paint(edit).length, 1);
  const replay: IHumanBrowBinding = paint(pair())[0]!;
  assert.deepEqual(replay.vertices, left.vertices);
  assert.deepEqual(new Uint8Array(replay.coverage.buffer), new Uint8Array(left.coverage.buffer));
});

test("canthi and crest follow independent shape edits and preserve the anatomical side", (): void => {
  for (const spacing of [20, 32]) {
    const skin: IHumanBrowSkin = fixture(spacing, 3);
    const positions: number[] = skin.bodyMesh.positions;
    for (const paint of prepareHumanBrowAppearance(skin)(pair())) {
      const sign: number = paint.side === "right" ? 1 : -1;
      const crest: number = sign === 1 ? 0.022 : 0.025;
      const root: number = paint.vertices[peak(paint)]!;
      assert.equal(positions[3 * root + 1], crest);
      assert.equal(positions[3 * root + 2], sign * spacing / 1000);
      let prior: number = -1;
      for (const vertex of paint.vertices) {
        assert.ok(vertex > prior);
        prior = vertex;
        const z: number = positions[3 * vertex + 2]! * sign;
        assert.ok(z > (spacing - 10) / 1000 && z < (spacing + 10) / 1000);
        assert.equal(skin.coordinates[3 * vertex], 0);
        const halfWidth: number = (9 - 7 * (1000 * z - spacing + 10) / 20) / 2000;
        // The conversion from millimetres and the linear interpolation
        // each round once. One binary64 epsilon metre covers this chart.
        assert.ok(Math.abs(positions[3 * vertex + 1]! - crest) <= halfWidth + Number.EPSILON);
      }
    }
  }
});

test("a measured wall beyond each canthus supports a round cap and an outward tail", (): void => {
  const skin: IHumanBrowSkin = fixture(20, 0, 6);
  const positions: number[] = skin.bodyMesh.positions;
  for (const paint of prepareHumanBrowAppearance(skin)(pair())) {
    const lateral: number[] = Array.from(
      paint.vertices,
      (id: number): number => Math.abs(positions[3 * id + 2]!),
    );
    // The nominal 4.5 mm radius at 10 mm reaches the 6 mm column,
    // excluding a point more than 4.5 mm from the centre of the cap.
    assert.equal(Math.min(...lateral), 0.006);
    assert.ok(Math.max(...lateral) > 0.03);
    assert.ok(Math.max(...lateral) < 0.036);
    for (const vertex of paint.vertices) {
      const z: number = Math.abs(positions[3 * vertex + 2]!);
      if (z < 0.01)
        assert.ok(Math.hypot(z - 0.01, positions[3 * vertex + 1]! - 0.022) < 0.0045);
    }
  }
});

test("directional attenuation flips across the eye while each side retains its own colour", (): void => {
  const skin: IHumanBrowSkin = fixture();
  const rest: number[] = skin.bodyMesh.positions;
  const input: ReturnType<typeof pair> = pair();
  for (const paint of prepareHumanBrowAppearance(skin)(input)) {
    const sign: number = paint.side === "right" ? 1 : -1;
    assert.equal(paint.color, input[paint.side].color);
    function coverage(y: number, z: number): number {
      const row: number = paint.vertices.findIndex(
        (id: number): boolean => rest[3 * id + 1] === y && rest[3 * id + 2] === sign * z,
      );
      assert.ok(row >= 0);
      return paint.coverage[row]!;
    }
    // At equal offsets the more vertical growth line passes closer
    // to the centre of its brush. Medial rows rise, lateral rows fall.
    assert.ok(coverage(0.021, 0.015) > coverage(0.023, 0.015));
    assert.ok(coverage(0.021, 0.025) < coverage(0.023, 0.025));
    assert.equal(coverage(0.021, 0.020), coverage(0.023, 0.020));
  }
});

test("interior mesh terraces do not become additional hairline landmarks", (): void => {
  const smooth: IHumanBrowSkin = fixture(20, 0, 6);
  const rough: IHumanBrowSkin = fixture(20, 0, 6);
  const points: number[] = rough.bodyMesh.positions;
  for (let i: number = 0; i < points.length; i += 3) {
    const z: number = Math.abs(points[i + 2]!);
    // Move the local prominence by one row between the canthus and the
    // terminal section without changing the frontal projection or support.
    if (z === 0.032 || z === 0.034)
      points[i] = 0.020 - Math.abs(points[i + 1]! - 0.023);
  }
  const reference: readonly IHumanBrowBinding[] = prepareHumanBrowAppearance(smooth)(pair());
  const result: readonly IHumanBrowBinding[] = prepareHumanBrowAppearance(rough)(pair());
  for (const side of [0, 1]) {
    const expected: IHumanBrowBinding = reference[side]!;
    const actual: IHumanBrowBinding = result[side]!;
    assert.deepEqual(actual.vertices, expected.vertices);
    assert.deepEqual(new Uint8Array(actual.coverage.buffer), new Uint8Array(expected.coverage.buffer));
    const row: number = actual.vertices.findIndex(
      (v: number): boolean => Math.abs(points[3 * v + 2]!) === 0.032 && points[3 * v + 1] === 0.022,
    );
    assert.ok(row >= 0);
    const flat: AutoMovieVector3Tuple = expected.direction(smooth, smooth.bodyMesh.positions, row);
    const changed: AutoMovieVector3Tuple = actual.direction(rough, points, row);
    assert.notEqual(changed[0], flat[0]);
  }
});

test("the same material tangent follows unilateral raise, blink, head turn and pose return", (): void => {
  const skin: IHumanBrowSkin = fixture();
  const rest: number[] = skin.bodyMesh.positions;
  const posed: number[] = rest.slice();
  // Raise only the left crest with a lateral gradient, close the port
  // and rotate the head a quarter turn about +Y, followed by translation.
  for (let i: number = 0; i < rest.length; i += 3) {
    const z: number = rest[i + 2]!;
    posed[i] = z;
    posed[i + 1] = skin.coordinates[i] === 0 ? rest[i + 1]! + (z < 0 ? -z / 2 : 0) : 0;
    posed[i + 2] = 1 - rest[i]!;
  }
  for (const paint of prepareHumanBrowAppearance(skin)(pair())) {
    const sign: number = paint.side === "right" ? 1 : -1;
    for (let row: number = 0; row < paint.vertices.length; ++row) {
      const [x, y, z]: AutoMovieVector3Tuple = paint.direction(skin, rest, row);
      const moved: AutoMovieVector3Tuple = paint.direction(skin, posed, row);
      const dy: number = sign === 1 ? y : y - z / 2;
      const norm: number = Math.hypot(z, dy, x);
      // Subtracting translated coordinates loses at most two ulps at
      // one metre per millimetre edge. Allow both edges and normalization.
      const tolerance: number = 8 * Number.EPSILON / 0.001;
      assert.ok(Math.hypot(moved[0] - z / norm, moved[1] - dy / norm,
        moved[2] + x / norm) <= tolerance);
      assert.ok(sign * z > 0);
      const vertex: number = paint.vertices[row]!;
      const d: number = sign * rest[3 * vertex + 2]!;
      const height: number = rest[3 * vertex + 1]!;
      if (d === 0.02 && height !== 0.022) assert.ok(y * (height - 0.022) < 0);
      if (d === 0.011) assert.ok(y > 0);
      if (d === 0.029) assert.ok(y < 0);
      const replay: AutoMovieVector3Tuple = paint.direction(skin, rest, row);
      assert.ok(Object.is(x, replay[0]) && Object.is(y, replay[1]) && Object.is(z, replay[2]));
    }
    assert.throws((): AutoMovieVector3Tuple => paint.direction(fixture(), rest, 0), /generation/u);
    assert.throws((): AutoMovieVector3Tuple => paint.direction(skin, rest, -1), /row/u);
    assert.throws((): AutoMovieVector3Tuple => paint.direction(skin, [], 0), /generation/u);
    assert.throws((): AutoMovieVector3Tuple => paint.direction(skin, new Float64Array(rest.length), 0), /Degenerate/u);
    const collapsed: number[] = rest.map(
      (value: number, index: number): number => index % 3 === 2 ? value : 0,
    );
    assert.throws((): AutoMovieVector3Tuple => paint.direction(skin, collapsed, peak(paint)), /triangle/u);
  }
});

test("absent landmarks refuse only a demanded side in left to right order", (): void => {
  const skin: IHumanBrowSkin = fixture();
  const none: IHumanBrowSkin = { ...skin, eyeMeshes: [] };
  const read: ReturnType<typeof prepareHumanBrowAppearance> = prepareHumanBrowAppearance(none);
  assert.throws((): void => { read(pair()); }, /left brow needs one globe/u);
  const input: ReturnType<typeof pair> = pair();
  input.left.density = 0;
  assert.throws((): void => { read(input); }, /right brow needs one globe/u);
  const right: IHumanBrowSkin = { ...skin, eyeMeshes: skin.eyeMeshes.slice(1) };
  assert.equal(prepareHumanBrowAppearance(right)(input).length, 1);
  const bare: IHumanBrowSkin = { ...skin, owners: ["trunk"] };
  assert.throws((): void => { prepareHumanBrowAppearance(bare)(pair()); }, /canthi/u);
  const missing: IHumanBrowSkin = { ...skin, owners: ["other", ...skin.owners.slice(1)] };
  assert.throws((): void => { prepareHumanBrowAppearance(missing)(pair()); }, /trunk/u);
  const unaligned: IHumanBrowSkin = { ...skin, coordinates: skin.coordinates.subarray(3) };
  assert.throws((): void => { prepareHumanBrowAppearance(unaligned)(pair()); }, /aligned/u);
  const flat: IHumanBrowSkin = fixture();
  for (let i: number = 0; i < flat.bodyMesh.positions.length; i += 3)
    flat.bodyMesh.positions[i] = 0.02;
  assert.throws((): void => { prepareHumanBrowAppearance(flat)(pair()); }, /ridge/u);
  input.right.density = NaN;
  assert.throws((): void => { read(input); }, /density/u);
  input.right.thickness = 0;
  assert.throws((): void => { read(input); }, /thickness/u);
});

test("an interior eye section crossing a shared edge is invariant to face order", (): void => {
  const skin: IHumanBrowSkin = fixture();
  for (const bone of skin.restBones)
    bone.worldPosition.z += 0.0005;
  const before: readonly IHumanBrowBinding[] = prepareHumanBrowAppearance(skin)(pair());
  const indices: number[] = skin.bodyMesh.indices!;
  const reversed: number[] = [];
  for (let i: number = indices.length - 3; i >= 0; i -= 3)
    reversed.push(indices[i]!, indices[i + 1]!, indices[i + 2]!);
  const next: IHumanBrowSkin = { ...skin, bodyMesh: { ...skin.bodyMesh, indices: reversed } };
  const after: readonly IHumanBrowBinding[] = prepareHumanBrowAppearance(next)(pair());
  for (const side of [0, 1]) {
    assert.deepEqual(after[side]!.vertices, before[side]!.vertices);
    assert.deepEqual(new Uint8Array(after[side]!.coverage.buffer), new Uint8Array(before[side]!.coverage.buffer));
  }
});
