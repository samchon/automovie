import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import type {
  IAutoMovieHumanAppearance,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import type { IHumanAppearanceFinding } from "../appearance-model/IHumanAppearanceFinding";
import { deriveHumanLidMargins } from "../eye-rig/deriveHumanLidMargins";
import type { IHumanBrowCards } from "./IHumanBrowCards";
import type { IHumanBrowDraw } from "./IHumanBrowDraw";
import type { IHumanBrowLine } from "./IHumanBrowLine";
import type { IHumanBrowProfile } from "./IHumanBrowProfile";
import type { IHumanBrowSet } from "./IHumanBrowSet";
import type { IHumanBrowSkin } from "./IHumanBrowSkin";
import { fitHumanBrowLine } from "./fitHumanBrowLine";
import { interpolateHumanBrowGuide } from "./interpolateHumanBrowGuide";
import { prepareHumanBrowAppearance } from "./prepareHumanBrowAppearance";
import { shadeHumanBrowHairs } from "./shadeHumanBrowHairs";

test.each([16, 32])("Prepare brow guide intervals once and handle coincident stations on %i intervals", (count) => {
  const rows: [number, number, number][] = Array.from({ length: count + 1 }, (_, i) => [
    (i / count) ** 2, 0, 1 + (i / count) ** 2,
  ]);
  let reads = 0;
  const measured = rows.map((row) => new Proxy(row, {
    get(target, key) {
      if (key === "0" || key === "1" || key === "2") ++reads;
      return Reflect.get(target, key);
    },
  }));
  const at = interpolateHumanBrowGuide(measured);
  const samples = Array.from({ length: count + 1 }, (_, i) => i / count);
  for (const x of [...samples, ...samples.reverse(), ...samples.map((s) => 0.75 + s / count)]) {
    const [lateral, height, width] = at(x);
    assert.ok(Math.abs(lateral - x) < 1e-14 && Math.abs(width - (1 + x)) < 1e-14);
    assert.equal(height, 0);
  }
  // Chord lengths 5 and 3 give the middle derivative (0.85, 0.3)
  // per unit of arc. Check the uneven cubic against its basis directly.
  const curve = interpolateHumanBrowGuide([[0, 0, 1], [3, 4, 2], [6, 4, 4]]);
  assert.equal(curve.span, 8);
  for (const s of [...samples, ...samples.reverse(), ...samples.map((x) => 0.625 + x / count)]) {
    const right = s >= 0.625;
    const width = right ? 3 : 5;
    const t = (s * 8 - (right ? 5 : 0)) / width;
    const u = 1 - t;
    const value = (a: number, b: number, da: number, db: number) =>
      a * u * u * (1 + 2 * t) + b * t * t * (1 + 2 * u) +
      width * t * u * (u * da - t * db);
    const [x, y, w] = curve(s);
    assert.ok(Math.abs(x - (right ? value(3, 6, 0.85, 1) : value(0, 3, 0.6, 0.85))) < 1e-14);
    assert.ok(Math.abs(y - (right ? value(4, 4, 0.3, 0) : value(0, 4, 0.8, 0.3))) < 1e-14);
    assert.ok(Math.abs(w - (right ? 2 + 2 * t : 1 + t)) < 1e-14);
  }
  const duplicate = interpolateHumanBrowGuide([rows[0]!, ...rows, rows[count]!]);
  for (const x of samples) assert.deepEqual(duplicate(x), at(x));
  assert.throws(() => interpolateHumanBrowGuide([[0, 0, 2], ...rows]), /width/u);
  assert.throws(() => interpolateHumanBrowGuide([rows[0]!, rows[0]!]), /finite/u);
  assert.ok(reads <= 3 * rows.length, String(reads));
});

/** Hairs of a brow. */
function countOf(set: IHumanBrowSet): number {
  return set.count / CORNERS;
}
const CORNERS: number = 2 * 7;

/** Radius of the fixture's forehead at its crest, millimetres. */
const ROUND: number = 20;

/** Depth of the forehead at a height over its crest, millimetres. */
function ridge(rise: number): number {
  return 20 - rise * rise / (2 * ROUND);
}

/**
 * Distance from the midline and height of MediaPipe's average eye corners, centimetres.
 */
const CANTHI: readonly (readonly [number, number])[] = [[1.856432, 2.585245], [4.445859, 2.663991]];

/**
 * Middle of a woman's brow at its head, over the outer rim of the iris and at its tail, centimetres: the lower edge
 * stands 1.85, 1.89 and 2.1 over the eye line and the brow is 0.85, 0.61 and 0.3 high.
 */
const MIDDLE: readonly (readonly [number, number])[] =
  [[1.50, 4.899618], [3.80, 4.819618], [5.30, 4.874618]];

/** Height in the average face that lies on the fixture's eye line, centimetres. */
const BASE: number = 2.624618;

/** Sizes of face on which a law of the brows is tested, millimetres per centimetre of the average face. */
const SCALES: readonly number[] = [8, 10, 11];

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
  const owners: string[] = ["trunk", "eye.pocket", "eyelid.right", "eye.pocket.mirror", "eyelid.left"];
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
    for (let y: number = 6; y <= 48; ++y)
      for (let z: number = 4; z <= 72; ++z) {
        // The forehead stands out most at the brow.
        const k: number = vertex(0, ridge(y - 2 * scale - lift), y, sign === 1 ? z : z - 76);
        if (y !== 6 && z !== 4) indices.push(k - 70, k - 1, k, k - 70, k, k - 69);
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

test("tint, density and thickness invalidate only their own side and dependencies", (): void => {
  const profile: IHumanBrowProfile = { margins: 0, lines: 0, hairs: 0 };
  const skin: IHumanBrowSkin = fixture();
  const rest: number[] = Array.from(skin.bodyMesh.positions);
  const grow: ReturnType<typeof prepareHumanBrowAppearance> = prepareHumanBrowAppearance(skin, profile);
  const input: ReturnType<typeof pair> = pair();
  assert.equal(grow().length, 0);
  input.left.density = input.right.density = 0;
  assert.equal(grow(input).length, 0);
  assert.deepEqual(profile, { margins: 0, lines: 0, hairs: 0 });

  const [left, right]: readonly IHumanBrowSet[] = grow(pair());
  assert.deepEqual([left!.side, left!.color], ["left", "red"]);
  assert.deepEqual([right!.side, right!.color], ["right", "black"]);
  assert.deepEqual(profile, { margins: 1, lines: 2, hairs: 2 });
  assert.equal(grow(pair())[0], left);

  const edit: ReturnType<typeof pair> = pair();
  edit.left.color = "gray";
  const [dyed, same]: readonly IHumanBrowSet[] = grow(edit);
  assert.equal(dyed!.color, "gray");
  assert.equal(dyed!.sample, left!.sample);
  assert.equal(dyed!.uvs, left!.uvs);
  assert.equal(same, right);
  assert.equal(profile.hairs, 2);

  /** Mean height of the roots over the first quarter, and mean width of the hairs. */
  function measure(set: IHumanBrowSet): [spread: number, width: number] {
    const { positions }: IHumanBrowDraw = set.sample(rest);
    const ys: number[] = Array.from(
      { length: countOf(set) / 4 }, (_: unknown, i: number): number => positions[3 * CORNERS * i + 1]!,
    );
    let width: number = 0;
    for (let i: number = 0; i < positions.length; i += 6)
      width += AutoMovieGeometryMath.hypot(positions[i + 4]! - positions[i + 1]!, positions[i + 5]! - positions[i + 2]!);
    return [Math.max(...ys) - Math.min(...ys), width];
  }
  const [spread, width]: ReturnType<typeof measure> = measure(left!);
  edit.left.thickness = 2;
  const wide: IHumanBrowSet = grow(edit)[0]!;
  edit.left.thickness = 0.3;
  const narrow: IHumanBrowSet = grow(edit)[0]!;
  // The middle line itself climbs over the first quarter, so the band is not all of it.
  assert.ok(measure(wide)[0] > 1.5 * spread && measure(narrow)[0] < 0.6 * spread);
  assert.equal(grow(edit)[1], right);
  assert.deepEqual(profile, { margins: 1, lines: 2, hairs: 4 });
  edit.left.thickness = 1;
  edit.left.density = 0.3;
  assert.ok(measure(grow(edit)[0]!)[1] < 0.6 * width);
  assert.equal(profile.hairs, 5);
  edit.left.density = 0;
  assert.deepEqual(grow(edit), [right]);
  assert.deepEqual(grow(pair())[0]!.sample(rest), left!.sample(rest));
});

test("a brow stands over its own eye as the average face's does, at any size and height", (): void => {
  const counts: number[] = [];
  for (const scale of SCALES) {
    const skin: IHumanBrowSkin = fixture(scale, 3);
    for (const set of prepareHumanBrowAppearance(skin)(pair())) {
      const sign: number = set.side === "right" ? 1 : -1;
      const rise: number = sign === 1 ? 0 : 3;
      counts.push(set.count);
      const { positions, normals }: IHumanBrowDraw = set.sample(skin.bodyMesh.positions);
      for (let i: number = 0; i < set.count; ++i) {
        // Every hair is lit as the forehead under it, whichever side it is on.
        const slope: number = (1000 * positions[3 * i + 1]! - 2 * scale - rise) / ROUND;
        const facing: number = (normals[3 * i]! + slope * normals[3 * i + 1]!) / AutoMovieGeometryMath.hypot(1, slope);
        assert.ok(facing > 0.99, `${set.side} ${scale} ${i}: ${facing}`);
      }
      const roots: [number, number][] = Array.from({ length: countOf(set) }, (_: unknown, hair: number) => {
        const at: number = 3 * CORNERS * hair;
        return [1000 * sign * positions[at + 2]!, 1000 * positions[at + 1]!];
      });
      // The body of the brow grows evenly to either side of its middle line.
      const [lateral, height]: readonly [number, number] = MIDDLE[1]!;
      const body: number[] = roots.filter(([z]) => Math.abs(z - scale * lateral) < 3).map(([, y]) => y);
      const mean: number = body.reduce((sum: number, y: number): number => sum + y / body.length, 0);
      assert.ok(
        Math.abs(mean - scale * (height - BASE) - rise) < 0.6,
        `${set.side} ${scale}: ${mean} for ${scale * (height - BASE) + rise}`,
      );
      // It reaches from one end of the line to the last tenth before the other.
      const reach: number[] = roots.map(([z]) => z);
      assert.ok(Math.abs(Math.min(...reach) - scale * MIDDLE[0]![0]) < 2);
      const tail: number = scale * MIDDLE[2]![0] - Math.max(...reach);
      assert.ok(tail > 0 && tail < 0.1 * scale * (MIDDLE[2]![0] - MIDDLE[0]![0]), `${tail}`);
    }
  }
  // A brow has hairs for its length, within one lock.
  for (const [i, scale] of SCALES.entries())
    assert.ok(Math.abs(counts[2 * i]! - counts[2]! * scale / 10) <= 3 * CORNERS);
});

test("the gap places the inner ends, and the length stretches every hair", (): void => {
  const skin: IHumanBrowSkin = fixture();
  const rest: number[] = Array.from(skin.bodyMesh.positions);
  /** Least distance of a root from the midline, and mean way from root to tip, millimetres. */
  function measure(more: Partial<IAutoMovieHumanAppearance["browPair"]["right"]>): [inner: number, length: number] {
    const input: ReturnType<typeof pair> = pair();
    input.right = { ...input.right, ...more };
    const set: IHumanBrowSet = prepareHumanBrowAppearance(skin)(input)[1]!;
    const { positions }: IHumanBrowDraw = set.sample(rest);
    let inner: number = Infinity;
    let length: number = 0;
    for (let hair: number = 0; hair < countOf(set); ++hair) {
      const root: number = 3 * CORNERS * hair;
      const tip: number = root + 3 * (CORNERS - 2);
      inner = Math.min(inner, 1000 * positions[root + 2]!);
      length += 1000 * AutoMovieGeometryMath.hypot(positions[tip + 1]! - positions[root + 1]!, positions[tip + 2]! - positions[root + 2]!) /
        countOf(set);
    }
    return [inner, length];
  }
  for (const gapMm of [14, 36]) assert.ok(Math.abs(measure({ gapMm })[0] - gapMm / 2) < 2, `${gapMm}`);
  assert.ok(measure({ lengthMm: 14.2 })[1] > 1.5 * measure({})[1]);
  assert.deepEqual(measure({ lengthMm: 7.1 }), measure({}));
});

test("a brow that does not stand over its eye is drawn and named", (): void => {
  const skin: IHumanBrowSkin = fixture();
  function moved(y: number, z: number): IHumanBrowSkin {
    return {
      ...skin,
      restBones: skin.restBones.map((frame: IAutoMovieResolvedBone): IAutoMovieResolvedBone => ({
        ...frame, worldPosition: { ...frame.worldPosition, y, z: frame.worldPosition.z + z },
      })),
    };
  }
  // The brow spans 38 mm, so its mean may lie 13.3 mm from the eye's centre,
  // and its lowest station, 21.85 mm above the eye corners, must clear the centre by 3.23.
  function judge(y: number, z: number): readonly string[] {
    const findings: IHumanAppearanceFinding[] = [];
    assert.equal(prepareHumanBrowAppearance(moved(y, z))(pair(), findings).length, 2);
    return findings.map(({ path }): string => path);
  }
  const both: readonly string[] = ["browPair.left", "browPair.right"];
  assert.deepEqual(judge(0.018, 0), []);
  assert.deepEqual(judge(0.019, 0), both);
  assert.deepEqual(judge(0, 0.02), both);
});

test.each(SCALES)("every hair lies on the round skin and faces out of it, at %s mm per centimetre of the average face", (scale: number): void => {
  const skin: IHumanBrowSkin = fixture(scale);
  for (const set of prepareHumanBrowAppearance(skin)(pair())) {
    const { positions }: IHumanBrowDraw = set.sample(skin.bodyMesh.positions);
    for (let i: number = 0; i < positions.length; i += 3) {
      // The least and the greatest stand of the layout. A face of the skin, one
      // millimetre wide, lies at most 0.00625 mm behind its curve.
      const stand: number = 1000 * positions[i]! - ridge(1000 * positions[i + 1]! - 2 * scale);
      assert.ok(stand > 0.04 && stand < 0.61, `${stand}`);
    }
    for (let i: number = 0; i < set.indices.length; i += 3) {
      const [a, b, c]: number[] = [0, 1, 2].map((k: number): number => 3 * set.indices[i + k]!);
      const facing: number =
        (positions[b! + 1]! - positions[a! + 1]!) * (positions[c! + 2]! - positions[a! + 2]!) -
        (positions[b! + 2]! - positions[a! + 2]!) * (positions[c! + 1]! - positions[a! + 1]!);
      assert.ok(facing > 0, `${set.side} ${i}`);
    }
  }
});

test.each(SCALES)("brows follow a unilateral raise, a head turn and the pose's return, at %s mm per centimetre of the average face", (scale: number): void => {
  const skin: IHumanBrowSkin = fixture(scale);
  const rest: number[] = Array.from(skin.bodyMesh.positions);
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
      assert.ok(AutoMovieGeometryMath.hypot(
        after.positions[i]! - z!, after.positions[i + 1]! - y!, after.positions[i + 2]! - 1 + x!,
      ) < 3 / 16_777_216);
      assert.ok(AutoMovieGeometryMath.hypot(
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

test.each(SCALES)("each hair runs from a root to a fine tip in a dye and a shade of its own, at %s mm per centimetre of the average face", (scale: number): void => {
  const skin: IHumanBrowSkin = fixture(scale);
  for (const set of prepareHumanBrowAppearance(skin)(pair())) {
    const { positions }: IHumanBrowDraw = set.sample(skin.bodyMesh.positions);
    function width(row: number): number {
      const [a, b]: number[] = [6 * row, 6 * row + 3];
      return AutoMovieGeometryMath.hypot(positions[b! + 1]! - positions[a! + 1]!, positions[b! + 2]! - positions[a! + 2]!);
    }
    assert.equal(set.shades.length, countOf(set));
    for (let hair: number = 0; hair < countOf(set); ++hair) {
      const first: number = CORNERS * hair;
      assert.deepEqual(Array.from(set.uvs.subarray(2 * first, 2 * first + 4)), [0, 0, 1, 0]);
      assert.deepEqual(Array.from(set.uvs.subarray(2 * (first + CORNERS) - 4, 2 * (first + CORNERS))), [0, 1, 1, 1]);
      assert.ok(width(first / 2 + 6) < 0.1 * width(first / 2 + 2));
    }
    // A single dye darkens evenly. Gray holds white and pigmented hairs.
    const plain: number[] = shadeHumanBrowHairs(set, "brown");
    const gray: number[] = shadeHumanBrowHairs(set, "gray");
    assert.equal(plain.length, 3 * set.count);
    let pigmented: number = 0;
    for (let i: number = 0; i < set.count; ++i) {
      const shade: number = set.shades[Math.floor(i / CORNERS)]!;
      assert.deepEqual(plain.slice(3 * i, 3 * i + 3), [shade, shade, shade]);
      const over: number = gray[3 * i]! / shade;
      assert.ok(over > 0 && over <= 1);
      if (over < 1) ++pigmented;
    }
    assert.ok(pigmented > 0 && pigmented < set.count);
    assert.equal(pigmented % CORNERS, 0);
  }
});

test("absent landmarks leave out only a demanded side, in left to right order", (): void => {
  const skin: IHumanBrowSkin = fixture();
  const none: IHumanBrowSkin = { ...skin, restBones: [] };
  const read: ReturnType<typeof prepareHumanBrowAppearance> = prepareHumanBrowAppearance(none);
  function judge(input: ReturnType<typeof pair>, reader: typeof read = read): readonly string[] {
    const findings: IHumanAppearanceFinding[] = [];
    reader(input, findings);
    return findings.map(({ path }): string => path);
  }
  assert.deepEqual(judge(pair()), ["browPair.left", "browPair.right"]);
  const input: ReturnType<typeof pair> = pair();
  input.left.density = 0;
  assert.deepEqual(judge(input), ["browPair.right"]);
  const right: IHumanBrowSkin = { ...skin, restBones: skin.restBones.slice(1) };
  assert.equal(prepareHumanBrowAppearance(right)(input).length, 1);
  const bare: IHumanBrowSkin = { ...skin, owners: ["trunk"] };
  assert.deepEqual(judge(pair(), prepareHumanBrowAppearance(bare)), ["browPair.left", "browPair.right"]);
  const unaligned: IHumanBrowSkin = { ...skin, coordinates: skin.coordinates.subarray(3) };
  assert.throws((): void => { prepareHumanBrowAppearance(unaligned)(pair()); }, /aligned/u);
  input.right.density = -1;
  assert.deepEqual(judge(input), ["browPair.right.density"]);
  input.right.density = 2;
  input.right.thickness = 0;
  assert.deepEqual(judge(input, prepareHumanBrowAppearance(skin)), ["browPair.right.thickness", "browPair.right.density"]);
});

test("a brow does not depend on the order of the skin's faces", (): void => {
  const skin: IHumanBrowSkin = fixture();
  const before: readonly IHumanBrowSet[] = prepareHumanBrowAppearance(skin)(pair());
  const indices: ArrayLike<number> = skin.bodyMesh.indices!;
  const reversed: number[] = [];
  for (let i: number = indices.length - 3; i >= 0; i -= 3)
    reversed.push(indices[i]!, indices[i + 1]!, indices[i + 2]!);
  const next: IHumanBrowSkin = { ...skin, bodyMesh: { ...skin.bodyMesh, indices: reversed } };
  for (const [index, set] of prepareHumanBrowAppearance(next)(pair()).entries()) {
    const expected: Float32Array = before[index]!.sample(skin.bodyMesh.positions).positions;
    // A vertex on a shared edge may take either face, which meet there.
    set.sample(skin.bodyMesh.positions).positions.forEach((value: number, i: number): void =>
      assert.ok(Math.abs(value - expected[i]!) < 1e-8));
  }
});

test("no two people share the hairs of a brow unless both state one seed", (): void => {
  const shades = (revision: string, seed?: number): ArrayLike<number> =>
    prepareHumanBrowAppearance({ ...fixture(), revision })(pair(), [], seed)[0]!.shades;
  assert.notDeepEqual(shades("one"), shades("another"));
  assert.deepEqual(shades("one", 5), shades("another", 5));
});

test.each(SCALES)("cards lie on the skin's own faces and hold as much hair as the ribbons, at %s mm per centimetre of the average face", (scale: number): void => {
  const skin: IHumanBrowSkin = fixture(scale);
  const rest: number[] = Array.from(skin.bodyMesh.positions);
  for (const set of prepareHumanBrowAppearance(skin)(pair())) {
    const { cards }: { readonly cards: IHumanBrowCards } = set;
    const { positions, normals }: IHumanBrowDraw = cards.sample(rest);
    for (let i: number = 0; i < cards.count; ++i) {
      const from: number = 3 * cards.sources[i]!;
      const stand: number = 1000 * (positions[3 * i]! - rest[from]!);
      assert.ok(stand > 0.04 && stand < 0.61, `${stand}`);
      assert.ok(Math.abs(positions[3 * i + 1]! - rest[from + 1]!) < 1e-8);
      assert.ok(Math.abs(positions[3 * i + 2]! - rest[from + 2]!) < 1e-8);
      assert.ok(normals[3 * i]! > 0.5);
    }
    // Area seen from the front, of the cards and of their pictures.
    function area(field: ArrayLike<number>, stride: number, first: number, face: number): number {
      const [a, b, c]: number[] = [0, 1, 2].map((k: number): number => stride * cards.indices[face + k]! + first);
      return ((field[b!]! - field[a!]!) * (field[c! + 1]! - field[a! + 1]!) -
        (field[b! + 1]! - field[a! + 1]!) * (field[c!]! - field[a!]!)) / 2;
    }
    let laid: number = 0;
    let texture: number = 0;
    for (let face: number = 0; face < cards.indices.length; face += 3) {
      const front: number = area(positions, 3, 1, face);
      assert.ok(front > 0, "a card looks into the skin");
      laid += front;
      texture += Math.abs(area(cards.uvs, 2, 0, face));
    }
    const { shade, width, height } = cards.draw(new Float32Array(3 * countOf(set)).fill(1));
    let covered: number = 0;
    for (let at: number = 3; at < shade.length; at += 4) covered += shade[at]! / 255 / width / height;
    const ribbons: Float32Array = set.sample(rest).positions;
    let hair: number = 0;
    for (let i: number = 0; i < set.indices.length; i += 3) {
      const [a, b, c]: number[] = [0, 1, 2].map((k: number): number => 3 * set.indices[i + k]!);
      hair += Math.abs(
        (ribbons[b! + 1]! - ribbons[a! + 1]!) * (ribbons[c! + 2]! - ribbons[a! + 2]!) -
        (ribbons[b! + 2]! - ribbons[a! + 2]!) * (ribbons[c! + 1]! - ribbons[a! + 1]!),
      ) / 2;
    }
    // Hairs cross, so the picture covers somewhat less than their sum.
    const share: number = covered / texture * laid / hair;
    assert.ok(share > 0.7 && share <= 1.01, `${share}`);
    // The cards follow a raised forehead as the hairs do.
    const raised: number[] = rest.map((value: number, i: number): number => i % 3 === 1 ? value + 0.004 : value);
    cards.sample(raised).positions.forEach((value: number, i: number): void =>
      assert.ok(Math.abs(value - positions[i]! - (i % 3 === 1 ? 0.004 : 0)) < 1e-8));
  }
});

test("a woman's brow rises to the outer corner of the eye, and a man's sinks towards it and is fuller", (): void => {
  const femaleSkin: IHumanBrowSkin = { ...fixture(10), sex: "female" };
  const maleSkin: IHumanBrowSkin = { ...fixture(10), sex: "male" };
  const female: IHumanBrowSet = prepareHumanBrowAppearance(femaleSkin)(pair())[1]!;
  const male: IHumanBrowSet = prepareHumanBrowAppearance(maleSkin)(pair())[1]!;
  const measureBrow = (skin: IHumanBrowSkin, set: IHumanBrowSet): {
    headY: number; peakY: number; peakEyePct: number; tailY: number; bandWidth: number; midStrandW: number;
  } => {
    const surface = {
      positions: skin.bodyMesh.positions,
      indices: skin.bodyMesh.indices!,
      coordinates: skin.coordinates,
      owners: skin.owners,
    };
    const line: IHumanBrowLine = fitHumanBrowLine(skin, surface, deriveHumanLidMargins(surface), "right")!;
    let peakIdx: number = 0;
    for (let i: number = 1; i < line.stations.length; ++i)
      if (line.stations[i]![1] > line.stations[peakIdx]![1]) peakIdx = i;
    const eyeIn: number = 10 * CANTHI[0]![0];
    const eyeOut: number = 10 * CANTHI[1]![0];
    const peakEyePct: number = (100 * (1000 * line.stations[peakIdx]![0] - eyeIn)) / (eyeOut - eyeIn);
    const pos: Float32Array = set.sample(skin.bodyMesh.positions).positions;
    const hairs: number = countOf(set);
    const roots: [number, number][] = Array.from({ length: hairs }, (_: unknown, h: number): [number, number] => [
      1000 * pos[3 * CORNERS * h + 2]!,
      1000 * pos[3 * CORNERS * h + 1]!,
    ]);
    const bodyYs: number[] = roots.filter(([rz]): boolean => Math.abs(rz - 27) < 4).map(([, y]): number => y);
    const bandWidth: number = Math.max(...bodyYs) - Math.min(...bodyYs);
    let midW: number = 0;
    for (let h: number = 0; h < hairs; ++h) {
      const a: number = 3 * (CORNERS * h + 4);
      midW += 1000 * AutoMovieGeometryMath.hypot(pos[a + 4]! - pos[a + 1]!, pos[a + 5]! - pos[a + 2]!);
    }
    return {
      headY: 1000 * line.stations[0]![1],
      peakY: 1000 * line.stations[peakIdx]![1],
      peakEyePct,
      tailY: 1000 * line.stations.at(-1)![1],
      bandWidth,
      midStrandW: midW / hairs,
    };
  };
  const f = measureBrow(femaleSkin, female);
  const m = measureBrow(maleSkin, male);
  // The survey reads a woman's brow highest over the outer corner of the eye, 1 mm over the inner one. A man's stands as
  // high as hers over the inner corner and sinks from there, to 2.6 mm lower over the outer one.
  assert.ok(f.peakEyePct > 90 && f.peakEyePct < 115, `female peak ${f.peakEyePct}%`);
  assert.ok(Math.abs(f.headY - m.headY) < 0.5, `heads ${f.headY} and ${m.headY}`);
  assert.ok(m.peakY - m.headY < 0.1, `male peak ${m.peakY} vs head ${m.headY}`);
  assert.ok(f.tailY - m.tailY > 2 && f.tailY - m.tailY < 4, `tails ${f.tailY} and ${m.tailY}`);
  // His is fuller in band and strand width.
  assert.ok(m.bandWidth > f.bandWidth + 1.5, `band ${m.bandWidth} vs ${f.bandWidth}`);
  // Realistic terminal brow hair caliber (~0.08-0.14 mm, not vanishing 0.02 mm).
  assert.ok(f.midStrandW > 0.08 && m.midStrandW > f.midStrandW, `strandW f=${f.midStrandW} m=${m.midStrandW}`);
});


test.each([16, 32])("keeps %i remote arm points out of both brow fits", (count) => {
  const skin = fixture();
  const positions = [...skin.bodyMesh.positions];
  const original = positions.length;
  const owners = [...skin.owners, "arm.left"];
  const coordinates = Float64Array.from([
    ...skin.coordinates,
    ...Array.from({ length: count }, () => [owners.length - 1, 0, 0]).flat(),
  ]);
  for (let i = 0; i < count; ++i)
    positions.push(-0.03, -0.065, (i % 2 ? 1 : -1) * 0.2);
  const indices = [...skin.bodyMesh.indices!];
  const surface = { positions, indices, owners, coordinates };
  const boundaries = deriveHumanLidMargins(surface);
  let reads = 0;
  const probe = new Proxy(positions, {
    get(target, key) {
      if (typeof key === "string" && /^\d+$/u.test(key) && Number(key) >= original) ++reads;
      return Reflect.get(target, key);
    },
  });
  const rows: { head?: number[] } = {};
  for (const side of ["left", "right"] as const) {
    const expected = fitHumanBrowLine(skin, skin.bodyMesh, boundaries, side);
    assert.ok(expected);
    assert.deepEqual(fitHumanBrowLine(
      { ...skin, owners, coordinates }, { positions: probe }, boundaries, side, rows,
    ), expected);
  }
  assert.equal(reads, 0);
});

test("a raised arm at jaw height changes neither brow", (): void => {
  const skin = fixture();
  const { positions, indices } = skin.bodyMesh;
  const base = positions.length / 3;
  const owners = [...skin.owners, "arm.left"];
  const measure = (owner: number) => {
    const surface = {
      positions: [...positions, -0.03, -0.065, -0.2, -0.04, -0.065, -0.2, -0.03, -0.066, -0.2],
      indices: [...indices!, base, base + 1, base + 2],
      coordinates: Float64Array.from([...skin.coordinates, owner, 0, 0, owner, 0, 0, owner, 0, 0]),
      owners,
    };
    const boundaries = deriveHumanLidMargins(surface);
    return (["left", "right"] as const).map((side) =>
      fitHumanBrowLine({ ...skin, owners, coordinates: surface.coordinates }, surface, boundaries, side)!.fullness);
  };
  assert.deepEqual(measure(owners.length - 1), [0, 0]);
  assert.deepEqual(measure(0), [1, 1]);
});
