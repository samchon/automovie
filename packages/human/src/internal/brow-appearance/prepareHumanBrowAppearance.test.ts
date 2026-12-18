import assert from "node:assert/strict";
import { test } from "vitest";

import type {
  IAutoMovieHumanAppearance,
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

/** Radius of the fixture's forehead at its crest, millimetres. */
const ROUND: number = 20;

/** Depth of the forehead at a height over its crest, millimetres. */
function ridge(rise: number): number {
  return 20 - rise * rise / (2 * ROUND);
}

/**
 * Distance from the midline and height of MediaPipe's average eye corners,
 * canonical_face_model.obj vertices 133 and 33, centimetres.
 */
const CANTHI: readonly (readonly [number, number])[] = [[1.856432, 2.585245], [4.445859, 2.663991]];

/**
 * The middle of its landmark pairs 55 and 107, 52 and 105, and 46 and 70, the
 * ends and the middle of the brow.
 */
const MIDDLE: readonly (readonly [number, number])[] =
  [[1.3082875, 4.577064], [3.860763, 4.8088585], [5.4871375, 4.0680830]];

/** Height in the average face that lies on the fixture's eye line, centimetres. */
const BASE: number = 2.624618;

/**
 * Rounded foreheads over diamond-shaped lid ports whose corners stand as the
 * average face's do.
 *
 * @param scale Millimetres per centimetre of the average face.
 * @param rise Height of the left eye over the right one, millimetres.
 */
function fixture(scale: number = 10, rise: number = 0): IHumanBrowSkin {
  const positions: number[] = [];
  const indices: number[] = [];
  const coordinates: number[] = [];
  const restBones: IAutoMovieResolvedBone[] = [];
  const owners: string[] = ["trunk", "eye.pocket", "eyelid.eye.pocket",
    "eye.pocket.mirror", "eyelid.eye.pocket.mirror"];
  function vertex(owner: number, x: number, y: number, z: number): number {
    coordinates.push(owner, 0, 0);
    return positions.push(x / 1000, y / 1000, z / 1000) / 3 - 1;
  }
  for (const sign of [-1, 1]) {
    const eye: "leftEye" | "rightEye" = sign === 1 ? "rightEye" : "leftEye";
    const lift: number = sign === 1 ? 0 : rise;
    const corners: [number, number][] = CANTHI.map(([lateral, height]): [number, number] =>
      [sign * scale * lateral, scale * (height - BASE) + lift]);
    const centre: number = (corners[0]![0] + corners[1]![0]) / 2;
    const owner: number = sign === 1 ? 1 : 3;
    restBones.push({
      bone: eye,
      worldPosition: { x: 0, y: lift / 1000, z: centre / 1000 },
      localRotation: { x: 0, y: 0, z: 0, w: 1 },
      worldRotation: { x: 0, y: 0, z: 0, w: 1 },
    });
    const port: number = vertex(owner + 1, 15, 6 + lift, centre);
    // The nose end comes first on the right and last on the left.
    const [first, last]: [number, number][] = sign === 1 ? corners : [corners[1]!, corners[0]!];
    const loop: number[] = [
      vertex(owner, 10, first![1], first![0]), vertex(owner, 10, 4 + lift, centre),
      vertex(owner, 10, last![1], last![0]), vertex(owner, 10, -4 + lift, centre),
    ];
    for (let i: number = 0; i < loop.length; ++i)
      indices.push(loop[i]!, loop[(i + 1) % loop.length]!, port);
    for (let y: number = 6; y <= 40; ++y)
      for (let z: number = 4; z <= 64; ++z) {
        // The forehead stands out most at the brow.
        const k: number = vertex(0, ridge(y - 2 * scale - lift), y, sign === 1 ? z : z - 68);
        if (y !== 6 && z !== 4) indices.push(k - 62, k - 1, k, k - 62, k, k - 61);
      }
  }
  return {
    revision: "ridge",
    bodyMesh: { positions, indices, normals: null, uvs: null, skin: null },
    coordinates: Float64Array.from(coordinates), owners, restBones,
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
  const profile: IHumanBrowProfile = { margins: 0, lines: 0, strips: 0 };
  const skin: IHumanBrowSkin = fixture();
  const rest: number[] = skin.bodyMesh.positions;
  const grow: ReturnType<typeof prepareHumanBrowAppearance> = prepareHumanBrowAppearance(skin, profile);
  const input: ReturnType<typeof pair> = pair();
  assert.equal(grow().length, 0);
  input.left.density = input.right.density = 0;
  assert.equal(grow(input).length, 0);
  assert.deepEqual(profile, { margins: 0, lines: 0, strips: 0 });

  const [left, right]: readonly IHumanBrowSet[] = grow(pair());
  assert.deepEqual([left!.side, left!.color, left!.density], ["left", "red", 0.85]);
  assert.deepEqual([right!.side, right!.color, right!.density], ["right", "black", 0.85]);
  assert.deepEqual(profile, { margins: 1, lines: 2, strips: 2 });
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

  /** Height of the nose end. */
  function height(set: IHumanBrowSet): number {
    const { positions }: IHumanBrowDraw = set.sample(rest);
    const ys: number[] = Array.from(
      { length: LAYERS * ROWS }, (_: unknown, i: number): number => positions[3 * COLUMNS * i + 1]!,
    );
    return Math.max(...ys) - Math.min(...ys);
  }
  edit.left.thickness = 2;
  const wide: IHumanBrowSet = grow(edit)[0]!;
  edit.left.thickness = 0.3;
  const narrow: IHumanBrowSet = grow(edit)[0]!;
  assert.ok(height(wide) > 1.8 * height(left!) && height(narrow) < 0.4 * height(left!));
  assert.equal(grow(edit)[1], right);
  assert.deepEqual(profile, { margins: 1, lines: 2, strips: 4 });
  edit.left.density = 0;
  assert.deepEqual(grow(edit), [right]);
  assert.deepEqual(grow(pair())[0]!.sample(rest), left!.sample(rest));
});

test("a brow stands over its own eye as the average face's does, at any size and height", (): void => {
  for (const scale of [8, 10, 11]) {
    const skin: IHumanBrowSkin = fixture(scale, 3);
    for (const set of prepareHumanBrowAppearance(skin)(pair())) {
      const sign: number = set.side === "right" ? 1 : -1;
      const rise: number = sign === 1 ? 0 : 3;
      assert.equal(set.count, LAYERS * ROWS * COLUMNS);
      const { positions, normals }: IHumanBrowDraw = set.sample(skin.bodyMesh.positions);
      const first: number[] = [];
      for (let i: number = 0; i < set.count; ++i) {
        const y: number = 1000 * positions[3 * i + 1]!;
        if (i % COLUMNS === 0) first.push(y);
        // Every strip faces away from the forehead, whichever side it is on.
        const slope: number = (y - 2 * scale - rise) / ROUND;
        const facing: number = (normals[3 * i]! + slope * normals[3 * i + 1]!) / Math.hypot(1, slope);
        assert.ok(facing > 0.9, `${set.side} ${scale} ${i}: ${facing}`);
      }
      // The source spreads its strips from 0.53 below the middle line to 0.67
      // above, so the nine millimetre end is 10.8 high. The offset along the
      // skin's normal and the ripple along the line add less than 0.4 mm.
      assert.ok(Math.abs(Math.max(...first) - Math.min(...first) - 10.8) < 0.4);
      // Its lowest strip ends on the middle line itself.
      const line: [number, number][] = Array.from({ length: COLUMNS }, (_: unknown, k: number) => {
        const at: number = 3 * ((ROWS - 1) * COLUMNS + k);
        return [1000 * sign * positions[at + 2]!, 1000 * positions[at + 1]!];
      });
      for (const [lateral, height] of MIDDLE) {
        const after: number = Math.max(1, line.findIndex(([z]) => z >= scale * lateral - 0.01));
        const [a, b]: [number, number][] = [line[after - 1]!, line[after]!];
        const t: number = Math.max(0, (scale * lateral - a![0]) / (b![0] - a![0]));
        const found: number = a![1] + t * (b![1] - a![1]);
        assert.ok(
          Math.abs(found - scale * (height - BASE) - rise) < 0.25,
          `${set.side} ${scale} ${lateral}: ${found} for ${scale * (height - BASE) + rise}`,
        );
      }
      assert.ok(Math.abs(line[0]![0] - scale * MIDDLE[0]![0]) < 0.5);
      assert.ok(Math.abs(line.at(-1)![0] - scale * MIDDLE[2]![0]) < 0.01);
    }
  }
});

test("a brow that would not stand over its eye is refused", (): void => {
  const skin: IHumanBrowSkin = fixture();
  function moved(y: number, z: number): IHumanBrowSkin {
    return {
      ...skin,
      restBones: skin.restBones.map((frame: IAutoMovieResolvedBone): IAutoMovieResolvedBone => ({
        ...frame, worldPosition: { ...frame.worldPosition, y, z: frame.worldPosition.z + z },
      })),
    };
  }
  // The brow spans 42 mm, so its mean may lie 14.6 mm from the eye's centre,
  // and its tail, 14.4 mm above the eye corners, must clear the centre by 3.6.
  assert.equal(prepareHumanBrowAppearance(moved(0.01, 0))(pair()).length, 2);
  assert.throws((): void => { prepareHumanBrowAppearance(moved(0.0115, 0))(pair()); }, /stand over/u);
  assert.throws((): void => { prepareHumanBrowAppearance(moved(0, 0.02))(pair()); }, /stand over/u);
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
    // Most of a 42 mm long brow that narrows from 11 mm, at one vertex per mm2.
    assert.ok(covered > 200);
  }
});

test("a brow clears the skin in an expression, or refuses one it cannot clear", (): void => {
  const plain: IHumanBrowSkin = fixture();
  const rest: number[] = plain.bodyMesh.positions;
  // One vertex on the left crest bulges between the corners of its cards.
  const vertex: number = Array.from(
    { length: rest.length / 3 }, (_: unknown, i: number): number => i,
  ).find((i: number): boolean => rest[3 * i + 1] === 0.022 && rest[3 * i + 2] === -0.032)!;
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
  const none: IHumanBrowSkin = { ...skin, restBones: [] };
  const read: ReturnType<typeof prepareHumanBrowAppearance> = prepareHumanBrowAppearance(none);
  assert.throws((): void => { read(pair()); }, /left brow needs one eye frame/u);
  const input: ReturnType<typeof pair> = pair();
  input.left.density = 0;
  assert.throws((): void => { read(input); }, /right brow needs one eye frame/u);
  const right: IHumanBrowSkin = { ...skin, restBones: skin.restBones.slice(1) };
  assert.equal(prepareHumanBrowAppearance(right)(input).length, 1);
  const bare: IHumanBrowSkin = { ...skin, owners: ["trunk"] };
  assert.throws((): void => { prepareHumanBrowAppearance(bare)(pair()); }, /canthi/u);
  const unaligned: IHumanBrowSkin = { ...skin, coordinates: skin.coordinates.subarray(3) };
  assert.throws((): void => { prepareHumanBrowAppearance(unaligned)(pair()); }, /aligned/u);
  input.right.density = NaN;
  assert.throws((): void => { read(input); }, /density/u);
  input.right.thickness = 0;
  assert.throws((): void => { read(input); }, /thickness/u);
});

test("a brow does not depend on the order of the skin's faces", (): void => {
  const skin: IHumanBrowSkin = fixture();
  const before: readonly IHumanBrowSet[] = prepareHumanBrowAppearance(skin)(pair());
  const indices: number[] = skin.bodyMesh.indices!;
  const reversed: number[] = [];
  for (let i: number = indices.length - 3; i >= 0; i -= 3)
    reversed.push(indices[i]!, indices[i + 1]!, indices[i + 2]!);
  const next: IHumanBrowSkin = { ...skin, bodyMesh: { ...skin.bodyMesh, indices: reversed } };
  for (const [index, set] of prepareHumanBrowAppearance(next)(pair()).entries()) {
    const expected: Float32Array = before[index]!.sample(skin.bodyMesh.positions).positions;
    // A vertex on a shared edge may take either face's normal, which differ by
    // one millimetre over the forehead's 20 mm radius along a 0.38 mm offset.
    set.sample(skin.bodyMesh.positions).positions.forEach((value: number, i: number): void =>
      assert.ok(Math.abs(value - expected[i]!) < 0.00002 + 1e-8));
  }
});
