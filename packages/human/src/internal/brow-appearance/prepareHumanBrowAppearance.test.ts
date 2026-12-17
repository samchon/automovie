import assert from "node:assert/strict";
import { test } from "vitest";

import type {
  IAutoMovieHumanAppearance,
  IAutoMovieHumanPreparedSkinEye,
  IAutoMovieMeshMorphTarget,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import type { IHumanBrowDraw } from "./IHumanBrowDraw";
import type { IHumanBrowProfile } from "./IHumanBrowProfile";
import type { IHumanBrowSet } from "./IHumanBrowSet";
import type { IHumanBrowSkin } from "./IHumanBrowSkin";
import { prepareHumanBrowAppearance } from "./prepareHumanBrowAppearance";

/** Strips, rows and columns of one brow in charbaby 047e164d's brow_layout. */
const LAYERS: number = 6;
const ROWS: number = 4;
const COLUMNS: number = 18;

/** Radius of the fixture's brow ridge at its crest, millimetres. */
const ROUND: number = 20;

/** Depth of the ridge at a height over its crest, millimetres. */
function ridge(rise: number): number {
  return 20 - rise * rise / (2 * ROUND);
}

/** Two rounded ridges with known crests over diamond-shaped lid ports. */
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
    for (let y: number = 10; y <= 40; ++y)
      for (let z: number = -edge; z <= edge; ++z) {
        const k: number = vertex(0, ridge(y - crest), y, centre + z);
        if (y !== 10 && z !== -edge)
          indices.push(k - stride - 1, k - 1, k, k - stride - 1, k, k - stride);
      }
  }
  return {
    revision: "ridge",
    bodyMesh: { positions, indices, normals: null, uvs: null, skin: null },
    coordinates: Float64Array.from(coordinates), owners, eyeMeshes, restBones,
  };
}

function pair(): IAutoMovieHumanAppearance["browPair"] {
  return { left: { color: "red" }, right: { color: "black" } };
}

/** Least distance from a skin point forward to the triangles drawn over it, metres. */
function gap(set: IHumanBrowSet, draw: IHumanBrowDraw, x: number, y: number, z: number): number {
  const p: ArrayLike<number> = draw.positions;
  let least: number = Infinity;
  for (let i: number = 0; i < set.indices.length; i += 3) {
    const [a, b, c]: number[] = [0, 1, 2].map((k: number): number => 3 * set.indices[i + k]!);
    function area(from: number, to: number): number {
      return (p[from + 1]! - y) * (p[to + 2]! - z) - (p[from + 2]! - z) * (p[to + 1]! - y);
    }
    const u: number = area(b!, c!);
    const v: number = area(c!, a!);
    const w: number = area(a!, b!);
    const total: number = u + v + w;
    if (total === 0 || Math.min(u / total, v / total, w / total) < 0) continue;
    least = Math.min(least, (u * p[a!]! + v * p[b!]! + w * p[c!]!) / total - x);
  }
  return least;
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
  const expected: readonly IHumanBrowSet[] = prepareHumanBrowAppearance(native)(pair());
  const actual: readonly IHumanBrowSet[] = prepareHumanBrowAppearance(skin)(pair());
  assert.equal(actual.length, 2);
  for (const [index, brow] of actual.entries()) {
    assert.equal(brow.side, expected[index]!.side);
    assert.deepEqual(brow.corners, expected[index]!.corners);
    assert.deepEqual(
      brow.sample(skin.bodyMesh.positions), expected[index]!.sample(native.bodyMesh.positions),
    );
  }
  const { lidMargins, ...bare }: IHumanBrowSkin = skin;
  assert.ok(lidMargins !== undefined);
  assert.throws((): void => { prepareHumanBrowAppearance(bare)(pair()); }, /canthi/u);
});

test("tint, density and thickness invalidate only their own side and dependencies", (): void => {
  const profile: IHumanBrowProfile = { margins: 0, ridges: 0, strips: 0 };
  const skin: IHumanBrowSkin = fixture();
  const rest: number[] = skin.bodyMesh.positions;
  const grow: ReturnType<typeof prepareHumanBrowAppearance> = prepareHumanBrowAppearance(skin, profile);
  const input: ReturnType<typeof pair> = pair();
  assert.equal(grow().length, 0);
  input.left.density = input.right.density = 0;
  assert.equal(grow(input).length, 0);
  assert.deepEqual(profile, { margins: 0, ridges: 0, strips: 0 });

  const [left, right]: readonly IHumanBrowSet[] = grow(pair());
  assert.deepEqual([left!.side, left!.color, left!.density], ["left", "red", 0.85]);
  assert.deepEqual([right!.side, right!.color, right!.density], ["right", "black", 0.85]);
  assert.deepEqual(profile, { margins: 1, ridges: 2, strips: 2 });
  assert.equal(grow(pair())[0], left);

  const edit: ReturnType<typeof pair> = pair();
  edit.left.color = "gray";
  edit.left.density = 0.5;
  const [dyed, same]: readonly IHumanBrowSet[] = grow(edit);
  assert.deepEqual([dyed!.color, dyed!.density], ["gray", 0.5]);
  assert.equal(dyed!.sample, left!.sample);
  assert.equal(dyed!.uvs, left!.uvs);
  assert.equal(same, right);
  assert.equal(profile.strips, 2);

  function height(set: IHumanBrowSet): number {
    const ys: number[] = Array.from(
      { length: set.count }, (_: unknown, i: number): number => set.sample(rest).positions[3 * i + 1]!,
    );
    return Math.max(...ys) - Math.min(...ys);
  }
  edit.left.thickness = 2;
  const wide: IHumanBrowSet = grow(edit)[0]!;
  edit.left.thickness = 0.3;
  const narrow: IHumanBrowSet = grow(edit)[0]!;
  assert.ok(height(wide) > 1.8 * height(left!) && height(narrow) < 0.4 * height(left!));
  assert.equal(grow(edit)[1], right);
  assert.deepEqual(profile, { margins: 1, ridges: 2, strips: 4 });
  edit.left.density = 0;
  assert.deepEqual(grow(edit), [right]);
  assert.deepEqual(grow(pair())[0]!.sample(rest), left!.sample(rest));
});

test("canthi and crest follow independent shape edits and preserve the anatomical side", (): void => {
  for (const spacing of [20, 32]) {
    const skin: IHumanBrowSkin = fixture(spacing, 3);
    for (const set of prepareHumanBrowAppearance(skin)(pair())) {
      const sign: number = set.side === "right" ? 1 : -1;
      const crest: number = sign === 1 ? 22 : 25;
      assert.equal(set.count, LAYERS * ROWS * COLUMNS);
      const { positions, normals }: IHumanBrowDraw = set.sample(skin.bodyMesh.positions);
      const first: number[] = [];
      for (let i: number = 0; i < set.count; ++i) {
        const y: number = 1000 * positions[3 * i + 1]!;
        const lateral: number = 1000 * sign * positions[3 * i + 2]!;
        // From one canthus to the other, where this skin ends.
        assert.ok(lateral > spacing - 10.001 && lateral < spacing + 10.001);
        if (i % COLUMNS === 0) first.push(y);
        // Every strip faces forward, whichever side it is on.
        assert.ok(normals[3 * i]! > 0.9);
      }
      // The source spreads its strips from 0.53 below the middle line to 0.67
      // above, so the nine millimetre end is 10.8 high. The offset along the
      // skin's normal adds up to 0.38 mm times a slope under one third.
      assert.ok(Math.abs(Math.max(...first) - Math.min(...first) - 10.8) < 0.2);
      assert.ok(Math.abs(Math.min(...first) - (crest - 0.53 * 9)) < 0.2);
    }
  }
});

test("a measured wall beyond each canthus carries the tail outward", (): void => {
  const skin: IHumanBrowSkin = fixture(20, 0, 6);
  for (const set of prepareHumanBrowAppearance(skin)(pair())) {
    const { positions }: IHumanBrowDraw = set.sample(skin.bodyMesh.positions);
    const lateral: number[] = Array.from(
      { length: set.count }, (_: unknown, i: number): number => Math.abs(positions[3 * i + 2]!),
    );
    assert.ok(Math.abs(Math.min(...lateral) - 0.01) < 1e-6);
    assert.ok(Math.max(...lateral) > 0.03 && Math.max(...lateral) < 0.036 + 1e-6);
  }
});

test("flat cards stay just in front of the round skin everywhere", (): void => {
  const skin: IHumanBrowSkin = fixture();
  const rest: number[] = skin.bodyMesh.positions;
  for (const set of prepareHumanBrowAppearance(skin)(pair())) {
    const draw: IHumanBrowDraw = set.sample(rest);
    let covered: number = 0;
    for (let v: number = 0; v < rest.length; v += 3) {
      if (skin.coordinates[v] !== 0) continue;
      const near: number = gap(set, draw, rest[v]!, rest[v + 1]!, rest[v + 2]!);
      if (near === Infinity) continue;
      ++covered;
      // The kept margin, in single precision.
      assert.ok(near > 0.00005 - 1e-8 && near < 0.0005, `${near}`);
    }
    // Most of a 20 mm long brow that narrows from 11 mm, at one vertex per mm2.
    assert.ok(covered > 100);
  }
});

test("a brow clears the skin in an expression, or refuses one it cannot clear", (): void => {
  const plain: IHumanBrowSkin = fixture();
  const rest: number[] = plain.bodyMesh.positions;
  // One vertex on the left crest bulges between the corners of its cards.
  const vertex: number = Array.from(
    { length: rest.length / 3 }, (_: unknown, i: number): number => i,
  ).find((i: number): boolean => rest[3 * i + 1] === 0.022 && rest[3 * i + 2] === -0.02)!;
  function bulge(depth: number): IHumanBrowSkin {
    const target: IAutoMovieMeshMorphTarget = {
      name: "browInnerUpLeft", indices: [vertex], positions: [depth, 0, 0], normals: null,
    };
    return { ...plain, bodyMesh: { ...plain.bodyMesh, targets: [target] } };
  }
  const posed: number[] = rest.slice();
  posed[3 * vertex]! += 0.0006;
  function over(skin: IHumanBrowSkin): number {
    const set: IHumanBrowSet = prepareHumanBrowAppearance(skin)(pair())[0]!;
    return gap(set, set.sample(posed), posed[3 * vertex]!, posed[3 * vertex + 1]!, posed[3 * vertex + 2]!);
  }
  // Without the expression in the body, the bulge pierces the cards.
  assert.ok(over(plain) < 0);
  assert.ok(over(bulge(0.0006)) > 0.00005 - 1e-8);
  assert.throws((): number => over(bulge(0.005)), /curves too sharply/u);
});

test("interior mesh terraces do not become additional hairline landmarks", (): void => {
  const smooth: IHumanBrowSkin = fixture(20, 0, 6);
  const rough: IHumanBrowSkin = fixture(20, 0, 6);
  const points: number[] = rough.bodyMesh.positions;
  for (let i: number = 0; i < points.length; i += 3) {
    const z: number = Math.abs(points[i + 2]!);
    // Sections step from the outer canthus, so move it off the mesh columns.
    if (rough.coordinates[i] !== 0 && z === 0.03)
      for (const { bodyMesh } of [smooth, rough])
        bodyMesh.positions[i + 2]! += 0.0003 * Math.sign(points[i + 2]!);
    // Move the local prominence by one row between the canthus and the
    // terminal section without changing the frontal projection or support.
    if (rough.coordinates[i] === 0 && (z === 0.032 || z === 0.034))
      points[i] = ridge(1000 * points[i + 1]! - 23) / 1000;
  }
  const reference: readonly IHumanBrowSet[] = prepareHumanBrowAppearance(smooth)(pair());
  for (const [index, set] of prepareHumanBrowAppearance(rough)(pair()).entries()) {
    const expected: Float32Array = reference[index]!.sample(smooth.bodyMesh.positions).positions;
    const actual: Float32Array = set.sample(points).positions;
    // A knot on a terrace would raise the line by a millimetre there. Only the
    // offset along a slightly turned normal may differ.
    for (let i: number = 1; i < actual.length; i += 3)
      assert.ok(
        Math.abs(actual[i]! - expected[i]!) < 0.0002,
        `${i}: ${actual.slice(i - 1, i + 2)} for ${expected.slice(i - 1, i + 2)}`,
      );
  }
});

test("brows follow a unilateral raise, a head turn and the pose's return", (): void => {
  const skin: IHumanBrowSkin = fixture();
  const rest: number[] = skin.bodyMesh.positions;
  const [left, right]: readonly IHumanBrowSet[] = prepareHumanBrowAppearance(skin)(pair());
  const still: IHumanBrowDraw[] = [left!.sample(rest), right!.sample(rest)];
  // Turn the head a quarter about +Y, then translate it a metre along +Z.
  const turned: number[] = rest.map((_: number, i: number): number =>
    [rest[i + 2 - (i % 3)]!, rest[i]!, 1 - rest[i - i % 3]!][i % 3]!);
  for (const [index, set] of [left!, right!].entries()) {
    const before: IHumanBrowDraw = still[index]!;
    const after: IHumanBrowDraw = set.sample(
      turned, undefined, { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
    );
    for (let i: number = 0; i < after.positions.length; i += 3) {
      const [x, y, z]: Float32Array = before.positions.subarray(i, i + 3);
      // A metre away, single precision holds a coordinate to 2 ** -24.
      assert.ok(Math.hypot(
        after.positions[i]! - z!, after.positions[i + 1]! - y!, after.positions[i + 2]! - 1 + x!,
      ) < 3 * 2 ** -24);
      assert.ok(Math.hypot(
        after.normals[i]! - before.normals[i + 2]!, after.normals[i + 1]! - before.normals[i + 1]!,
        after.normals[i + 2]! + before.normals[i]!,
      ) < 2e-3);
    }
  }
  // Lift the whole left forehead by 4 mm.
  const raised: number[] = rest.map((value: number, i: number): number =>
    i % 3 === 1 && rest[i + 1]! < 0 && skin.coordinates[i - 1] === 0 ? value + 0.004 : value);
  const up: Float32Array = left!.sample(raised).positions;
  for (let i: number = 0; i < up.length; ++i)
    assert.ok(Math.abs(up[i]! - still[0]!.positions[i]! - (i % 3 === 1 ? 0.004 : 0)) < 1e-8);
  assert.deepEqual(right!.sample(raised), still[1]);
  assert.deepEqual(left!.sample(rest), still[0]);
  const reused: IHumanBrowDraw = left!.sample(raised);
  assert.equal(left!.sample(rest, reused), reused);
  assert.deepEqual(reused, still[0]);
});

test("each brow's strips show their own band of the image, medial end first", (): void => {
  const skin: IHumanBrowSkin = fixture();
  for (const { uvs, sample } of prepareHumanBrowAppearance(skin)(pair())) {
    const { positions }: IHumanBrowDraw = sample(skin.bodyMesh.positions);
    let above: number = 0;
    for (let layer: number = 0; layer < LAYERS; ++layer) {
      const rows: number[] = [];
      for (let i: number = 0; i < ROWS * COLUMNS; ++i) {
        const vertex: number = layer * ROWS * COLUMNS + i;
        rows.push(uvs[2 * vertex + 1]!);
        // U grows with the distance from the nose.
        if (i % COLUMNS !== 0) {
          assert.ok(uvs[2 * vertex]! > uvs[2 * vertex - 2]!);
          assert.ok(Math.abs(positions[3 * vertex + 2]!) > Math.abs(positions[3 * vertex - 1]!) - 0.0002);
        }
      }
      assert.ok(Math.min(...rows) > above && Math.max(...rows) < 1);
      above = Math.max(...rows);
    }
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
  const before: readonly IHumanBrowSet[] = prepareHumanBrowAppearance(skin)(pair());
  const indices: number[] = skin.bodyMesh.indices!;
  const reversed: number[] = [];
  for (let i: number = indices.length - 3; i >= 0; i -= 3)
    reversed.push(indices[i]!, indices[i + 1]!, indices[i + 2]!);
  const next: IHumanBrowSkin = { ...skin, bodyMesh: { ...skin.bodyMesh, indices: reversed } };
  for (const [index, set] of prepareHumanBrowAppearance(next)(pair()).entries()) {
    const expected: Float32Array = before[index]!.sample(skin.bodyMesh.positions).positions;
    // A vertex on a shared edge may take either face's normal, which differ by
    // one millimetre over the ridge's 20 mm radius along a 0.38 mm offset.
    set.sample(skin.bodyMesh.positions).positions.forEach((value: number, i: number): void =>
      assert.ok(Math.abs(value - expected[i]!) < 0.00002 + 1e-8));
  }
});
