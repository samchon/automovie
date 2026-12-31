import { nclose } from "@automovie/config";
import { AutoMovieGeometryMath, AutoMovieGeometryScatteredFieldOperations, AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieResolvedBone } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHumanBandAudit } from "../test/skin-rig/prepareHumanBandAudit";
import { holdHumanSkinRings } from "./holdHumanSkinRings";
import { humanSkinHolds } from "./humanSkinHolds";
import { weighSkinRows } from "./weighSkinRows";

const still = { x: 0, y: 0, z: 0, w: 1 };
const [RINGS, AROUND]: readonly [number, number] = [41, 12];

/** A closed upright tube two metres high and 0.1 thick to each side, whose rings stand 0.05 apart from the top down. */
function tube(): { readonly positions: number[]; readonly indices: number[] } {
  const positions: number[] = [];
  const indices: number[] = [];
  for (let r: number = 0; r < RINGS; ++r)
    for (let k: number = 0; k < AROUND; ++k) {
      const angle: number = 2 * Math.PI * k / AROUND;
      positions.push(0.1 * AutoMovieGeometryMath.cos(angle), 2 - 2 * r / (RINGS - 1), 0.1 * AutoMovieGeometryMath.sin(angle));
      if (r === 0) continue;
      const [a, b]: [number, number] = [AROUND * r + k, AROUND * r + (k + 1) % AROUND];
      indices.push(a - AROUND, b - AROUND, a, a, b - AROUND, b);
    }
  const [top, bottom]: [number, number] = [AROUND * RINGS, AROUND * RINGS + 1];
  positions.push(0, 2, 0, 0, 0, 0);
  for (let k: number = 0; k < AROUND; ++k) {
    const next: number = (k + 1) % AROUND;
    indices.push(top, next, k, bottom, AROUND * (RINGS - 1) + k, AROUND * (RINGS - 1) + next);
  }
  return { positions, indices };
}

const at = (bone: string, y: number): IAutoMovieResolvedBone => ({ bone, localRotation: still, worldRotation: still, worldPosition: { x: 0, y, z: 0 } });
const REST: readonly IAutoMovieResolvedBone[] = [at("trunk", 1.95), at("limb", 1), at("end", 0.05)];

test("a refined trunk cut is distinct from its requested level and the final limb owners", (): void => {
  const { positions, indices } = tube();
  // Lift the floor by 250 mm. The limb occupies the trunk down to 963 mm
  // above the floor. Its own cut and the first free trunk plane cross the
  // same band of triangles between 950 and 1000 mm.
  const input = {
    positions: positions.map((x, i) => i % 3 === 1 ? x + 0.25 : x), indices,
    rest: [at("trunk", 1.8), at("limb", 1.25), at("end", 1.213), at("missing", 3.25)],
    holds: [
      { bone: "limb", toward: "end", height: 0.975 },
      { bone: "trunk", toward: null, height: 0.986 },
      { bone: "missing", toward: null, height: 3 },
    ],
  };
  const plain = holdHumanSkinRings(input);
  const planes: [string, number][] = [];
  const observed = holdHumanSkinRings({ ...input, onTrunkPlane: (bone, y) => planes.push([bone, y]) });
  assert.deepEqual(observed, plain);
  assert.deepEqual(observed.missing, ["missing"]);
  assert.equal(observed.held.size, 2 * AROUND);
  assert.deepEqual([...new Set(observed.held.values())], ["limb"]);
  assert.deepEqual(planes.map(([bone]) => bone), ["trunk"]);
  // On a 1.25 mm grid from 986 mm, 962.25 clears the limb and 963.5 does not.
  assert.ok(nclose(planes[0]![1], 1.21225, 1e-12));
});

test("no turn of a limb reaches past its two rings, and the skin blends between them", (): void => {
  const { positions, indices } = tube();
  const { held } = holdHumanSkinRings({
    positions, indices, rest: REST,
    holds: [{ bone: "trunk", toward: null, height: 1.225 }, { bone: "limb", toward: "end", height: 0.875 }],
  });
  const palette: readonly string[] = REST.map(({ bone }) => bone);
  const shareAt = (slot: number, rings: ReadonlyMap<number, string>): number[] => {
    const { starts, counts, slots, weights } = weighSkinRows({
      positions, indices, palette, rest: REST, parents: new Map([["trunk", null], ["limb", "trunk"], ["end", "limb"]]),
      helpers: [], given: new Map(), ends: new Map([["end", [{ x: 0, y: 0.02, z: 0 }]]]),
      held: new Map(), rings: { limbs: ["limb"], bones: rings }, plates: new Int32Array(positions.length / 3).fill(-1),
    });
    return Array.from({ length: RINGS }, (_, r) => {
      const v: number = AROUND * r;
      return Array.from({ length: counts[v]! }, (__, k) => (slots[starts[v]! + k] === slot ? weights[starts[v]! + k]! : 0)).reduce((a, b) => a + b, 0);
    });
  };
  const [limb, trunk]: readonly (readonly number[][])[] = [1, 0].map((slot) => [shareAt(slot, new Map()), shareAt(slot, held)]);
  // Rings 15 and 16 lie at 1.25 and 1.2, and rings 22 and 23 at 0.9 and 0.85.
  for (const r of [14, 15, 16]) assert.ok(limb![0]![r]! > 0.001 && limb![1]![r]! < 1e-9, `${r}: ${limb![0]![r]} and ${limb![1]![r]}`);
  for (const r of [22, 23, 24]) assert.ok(trunk![0]![r]! > 0.001 && trunk![1]![r]! < 1e-9, `${r}: ${trunk![0]![r]} and ${trunk![1]![r]}`);
  for (let r: number = 17; r < 23; ++r) assert.ok(limb![1]![r]! > limb![1]![r - 1]!, `${r}: ${limb![1]![r]} after ${limb![1]![r - 1]}`);
});

test("a ring takes nothing from the bones of the trunk that part the skin there", (): void => {
  const { positions, indices } = tube();
  // The ring runs over the joint of two bones of the trunk, and the limb begins a metre under it.
  const rest: readonly IAutoMovieResolvedBone[] = [at("low", 1.95), at("high", 1.5), at("limb", 0.5)];
  const { held } = holdHumanSkinRings({ positions, indices, rest, holds: [{ bone: "high", toward: null, height: 1.525 }] });
  const palette: readonly string[] = rest.map(({ bone }) => bone);
  const [open, ringed] = [new Map<number, string>(), held].map((bones) => weighSkinRows({
    positions, indices, palette, rest, parents: new Map([["low", null], ["high", "low"], ["limb", "high"]]),
    helpers: [], given: new Map(), ends: new Map([["limb", [{ x: 0, y: 0.02, z: 0 }]]]),
    held: new Map(), rings: { limbs: ["limb"], bones }, plates: new Int32Array(positions.length / 3).fill(-1),
  }));
  const shareOf = (rows: ReturnType<typeof weighSkinRows>, v: number): number =>
    Array.from({ length: rows.counts[v]! }, (_, k) => (rows.slots[rows.starts[v]! + k] === 1 ? rows.weights[rows.starts[v]! + k]! : 0)).reduce((a, b) => a + b, 0);
  assert.equal(held.size, 2 * AROUND);
  for (const v of held.keys()) assert.ok(shareOf(open!, v) > 0.1 && shareOf(open!, v) < 0.9);
  for (let v: number = 0; v < AROUND * RINGS; ++v) assert.ok(Math.abs(shareOf(open!, v) - shareOf(ringed!, v)) < 1e-3, `${v}: ${shareOf(open!, v)} and ${shareOf(ringed!, v)}`);
});

test("a limb that runs over the middle of the body all the way gets no ring", (): void => {
  const { positions, indices } = tube();
  const right: number = positions.length / 3;
  const pair: number[] = [...positions.map((one, i) => (i % 3 === 2 ? one + 0.09 : one)), ...positions.map((one, i) => (i % 3 === 2 ? one - 0.09 : one))];
  const rest: readonly IAutoMovieResolvedBone[] = [
    { ...at("limb", 1), worldPosition: { x: 0, y: 1, z: 0.09 } }, { ...at("end", 0.05), worldPosition: { x: 0, y: 0.05, z: 0.3 } },
  ];
  const refused: unknown[] = [];
  const { held, missing } = holdHumanSkinRings({
    positions: pair, indices: [...indices, ...indices.map((v) => v + right)], rest, holds: [{ bone: "limb", toward: "end", height: 0.8 }],
    onBand: (bone, reason) => refused.push([bone, reason]),
  });
  // The tube reaches 10 mm over the middle, so no ring of it lies clear, and the skin blends there as elsewhere.
  assert.equal(held.size, 0);
  assert.deepEqual(missing, ["limb"]);
  holdHumanSkinRings({
    positions, indices, rest: REST, holds: [{ bone: "trunk", toward: null, height: 3 }],
    onBand: (bone, reason) => refused.push([bone, reason]),
  });
  assert.deepEqual(refused, [["limb", "joined"], ["trunk", "missing"]]);
});

test("rig motion audit follows material sections through rigid motion, axial stretch and collapse", () => {
  for (const count of [1, 2]) {
    const { positions, indices } = tube();
    if (count === 2) {
      for (let i = 0; i < positions.length; i += 3) positions[i + 2]! *= 0.7;
    }
    const holds = Array.from({ length: count }, (_, i) => ({ bone: "trunk", toward: null, height: 1.525 - 0.5 * i }));
    const bands: number[][] = [];
    const input = {
      positions, indices, rest: REST, holds,
      onBand: (_bone: string, faces: readonly number[] | "missing" | "joined") => {
        assert.ok(typeof faces !== "string");
        bands.push([...faces]);
      },
    };
    const plain = holdHumanSkinRings({ positions, indices, rest: REST, holds });
    assert.deepEqual(holdHumanSkinRings(input), plain);
    assert.equal(bands.length, count);
    let reads = 0;
    for (const faces of bands) {
      assert.equal(faces.length, 2 * AROUND);
      const read = prepareHumanBandAudit(positions, indices, faces)!;
      const pose = (x: number, y: number, z: number): number[] => positions.map((v, i) =>
        i % 3 === 0 ? 5 - z * positions[i + 2]! : i % 3 === 1 ? 3 + y * v : 1 + x * positions[i - 2]!);
      const rigid = read(pose(1, 1, 1));
      for (const value of [rigid.volume, ...rigid.widths, ...rigid.stretches]) assert.ok(Math.abs(value - 1) < 1e-10);
      const stretch = read(pose(1, 1.5, 1));
      assert.ok(Math.abs(stretch.volume - 1.5) < 1e-10);
      assert.ok(Math.abs(stretch.stretches[0]! - 1) < 1e-10 && Math.abs(stretch.stretches[1]! - 1.5) < 1e-10);
      const same = pose(0.5, 1, 2);
      const flat = read(new Proxy(same, { get(data, key) {
        if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
        return Reflect.get(data, key);
      } }));
      assert.ok(Math.abs(flat.volume - 1) < 1e-10);
      assert.ok(Math.min(...flat.widths) < 0.6 && Math.max(...flat.widths) > 1.9);
      assert.ok(flat.stretches[0]! < 0.8 && flat.stretches[1]! > 1.8);
      assert.deepEqual(read(pose(1, 1, 1)), rigid);
      assert.equal(prepareHumanBandAudit(positions, indices, faces.slice(0, 1)), undefined);
      const level = Math.min(...faces.map((f) => positions[3 * indices[3 * f]! + 1]!));
      for (let i = 0; i <= 12; ++i) {
        // Bend about the lower rim. The far rim pinches as the joint closes.
        const angle = Math.PI * i / 36;
        const bent = [...positions];
        for (let k = 0; k < positions.length; k += 3) {
          const y = positions[k + 1]! - level;
          if (y <= 0) continue;
          const x = positions[k]! * (1 - i / 24);
          bent[k] = x * AutoMovieGeometryMath.cos(angle) - y * AutoMovieGeometryMath.sin(angle);
          bent[k + 1] = level + x * AutoMovieGeometryMath.sin(angle) + y * AutoMovieGeometryMath.cos(angle);
        }
        const bentBand = read(bent);
        assert.ok(Math.abs(Math.min(...bentBand.widths) - (1 - i / 24)) < 1e-10);
        if (i === 12) assert.ok(bentBand.volume < 0.9 && bentBand.stretches[0]! < 0.8);
      }
    }
    assert.equal(reads, count * 6 * AROUND);
  }
});

test("a material band counts seam copies once and rejects an extra face or a separate sheet", () => {
  const { positions, indices } = tube();
  const faces = Array.from({ length: 2 * AROUND }, (_, i) => i);
  const direct = prepareHumanBandAudit(positions, indices, faces)!;
  assert.equal(prepareHumanBandAudit(positions, indices, [...faces, 0]), undefined);
  const last = indices.length / 3;
  // The bottom cap has a boundary of its own. Two detached discs also
  // have two rings but do not bound a single material band.
  const caps = Array.from({ length: 2 * AROUND }, (_, i) => last - i - 1);
  assert.equal(prepareHumanBandAudit(positions, indices, caps), undefined);
  const count = positions.length / 3;
  const copied = [...positions, ...positions.slice(0, 3)];
  const split = [...indices];
  split[0] = count;
  const vertices = Array.from({ length: count + 1 }, (_, i) => i);
  const sources = [{ domain: "tube", id: 0, count }, { domain: "tube", id: 0 }];
  const read = prepareHumanBandAudit(copied, split, faces, { sources, vertices })!;
  assert.deepEqual(read(copied), direct(positions));
  const moved = copied.slice();
  moved[3 * count + 2] = 0.002;
  assert.equal(read(moved).seamGap, 0.002);
  assert.equal(read(copied).seamGap, 0);
  assert.equal(prepareHumanBandAudit(copied, split, faces, {
    sources: [{ domain: "tube", id: 0, count: count + 1 }], vertices,
  }), undefined);
});

test("narrow material rings locate a pinch and distinguish opposed widths from signed volume", () => {
  const { positions, indices } = tube();
  const bands = (count: number) => Array.from({ length: count }, (_, i) => {
    const length = 2 * AROUND * (16 / count);
    return prepareHumanBandAudit(positions, indices, Array.from({ length }, (_, j) => i * length + j))!;
  });
  const wide = bands(4), narrow = bands(16);
  const pinched = positions.slice();
  // Ring 6 falls between the wide sections at rings 4 and 8.
  for (let i = 6 * AROUND; i < 7 * AROUND; ++i) pinched[3 * i]! *= 0.5;
  for (const read of wide) assert.ok(read(pinched).widths.every((w) => w === 1));
  const narrowed = narrow.map((read) => Math.min(...read(pinched).widths));
  assert.deepEqual(narrowed.flatMap((w, i) => w < 1 ? [i] : []), [5, 6]);
  assert.ok(Math.abs(narrowed[5]! - 0.5) < 1e-10);
  // The two lobes of (cos t, sin 2t) have equal and opposite signed
  // areas. The long chord survives while the other pair meets.
  const folded = positions.slice();
  for (let i = 0; i < 2 * AROUND; ++i)
    folded[3 * i + 2] = 2 * positions[3 * i]! * positions[3 * i + 2]! / 0.1;
  const read = narrow[0]!;
  const before = read(positions);
  const knot = read(folded);
  assert.ok(Math.abs(knot.volume) < 1e-10);
  assert.ok(Math.min(...knot.widths) < 1e-10);
  assert.ok(Math.abs(Math.max(...knot.widths) - 1) < 1e-10);
  assert.deepEqual(read(positions), before);
});

test("Test compact corrections on combined bends without moving distant skin", () => {
  const { positions } = tube();
  // Compose a twist of the long axis with hip flexion or shoulder elevation.
  // Adding the individual displacements omits the mixed term at each landmark.
  const landmarks = [[0.1, 0, 0], [-0.1, 0, 0]];
  const prepared = AutoMovieGeometryScatteredFieldOperations.prepareScatteredField({ places: landmarks, reach: 0.15 });
  assert.ok(prepared.success);
  for (const joint of ["hip", "shoulder"]) {
    for (const [bend, twist] of [[0, 0], [1, 0], [0, 1], [1, 1], [0.5, -0.75], [-0.25, 0.5]] as const) {
      const { cos, sin } = AutoMovieGeometryMath;
      const place = (a: number, b: number): AutoMovieVector3Tuple => joint === "hip"
        ? [0.1 * cos(b), 0.1 * sin(a) * sin(b), -0.1 * cos(a) * sin(b)]
        : [0.1 * cos(a) * cos(b), 0.1 * sin(a) * cos(b), -0.1 * sin(b)];
      const separate = AutoMovieGeometrySolidVector.add(place(bend, 0), AutoMovieGeometrySolidVector.sub(place(0, twist), place(0, 0)));
      const exact = place(bend, twist);
      const shift = AutoMovieGeometrySolidVector.sub(exact, separate);
      if (bend && twist) assert.ok(AutoMovieGeometrySolidVector.norm(shift) > 0.001);
      else assert.ok(AutoMovieGeometrySolidVector.norm(shift) < 1e-12);
      const corrected = prepared.value.solve([0, 1], [shift, AutoMovieGeometrySolidVector.scale(shift, -1)]);
      assert.ok(corrected.success);
      for (const [i, p] of landmarks.entries()) {
        const sign = i ? -1 : 1;
        const actual = AutoMovieGeometrySolidVector.add(AutoMovieGeometrySolidVector.scale(separate, sign), corrected.value.at(p));
        assert.ok(AutoMovieGeometrySolidVector.distance(actual, AutoMovieGeometrySolidVector.scale(exact, sign)) < 1e-12);
      }
      for (const count of [AROUND, 2 * AROUND]) {
        let reads = 0;
        for (let i = 0; i < count; ++i) {
          const point = new Proxy([0, 1 + i / AROUND, 0], { get(data, key) {
            if (key === "0") ++reads;
            return Reflect.get(data, key);
          } });
          const far = corrected.value.at(point);
          assert.ok(far.every((x) => x === 0));
        }
        assert.equal(reads, 2 * count);
      }
    }
  }
  // Parent-space landmarks on opposite sides of a joint. Their supports
  // overlap on the surface but neither landmark influences the other.
  for (const [elevation, rotation] of [[0, 0], [1, 0], [0, 1], [1, 1], [0.5, -0.75], [-0.25, 0.5]] as const) {
    const lost = 0.02 * elevation * rotation;
    const places = [[0.1, 1, 0], [-0.1, 1, 0]];
    const reach = 0.15;
    const field = AutoMovieGeometryScatteredFieldOperations.prepareScatteredField({ places, reach });
    assert.ok(field.success);
    const solved = field.value.solve([0, 1], [[lost, 0, 0], [-lost, 0, 0]]);
    assert.ok(solved.success);
    // Independent axes alone leave a pinch of twice the missing displacement.
    const left = 0.1 - lost + solved.value.at(places[0]!)[0];
    const right = -0.1 + lost + solved.value.at(places[1]!)[0];
    assert.ok(Math.abs(left - right - 0.2) < 1e-12);
    if (lost) assert.ok(Math.abs(0.2 - 2 * lost - 0.2) > 0.001);
    for (let i = 0; i < positions.length; i += 3) {
      const point = positions.slice(i, i + 3);
      const shift = solved.value.at(point);
      if (Math.abs(point[1]! - 1) >= reach) assert.ok(shift.every((x) => x === 0));
      assert.ok(Math.abs(shift[0]) <= Math.abs(lost) + 1e-12);
    }
    // Halfway to the edge of a single support the C2 polynomial is 7/64.
    assert.ok(Math.abs(solved.value.at([0.1, 1.075, 0])[0] - 7 * lost / 64) < 1e-12);
  }
});

test("humanSkinHolds keeps chest at axillaHeight and clears upper-arm rings distally by stature share", (): void => {
  const adult = humanSkinHolds({ axillaHeight: 1244, stature: 1629 });
  const chest = adult.find((h) => h.bone === "chest")!;
  const hips = adult.find((h) => h.bone === "hips")!;
  const left = adult.find((h) => h.bone === "leftUpperArm")!;
  const right = adult.find((h) => h.bone === "rightUpperArm")!;
  assert.equal(chest.height, 1.244);
  assert.ok(nclose(hips.height, 0.6 * 1.629, 1e-12));
  assert.equal(left.height, right.height);
  assert.ok(left.height < chest.height - 0.035 && left.height > chest.height - 0.045, String(chest.height - left.height));
  const child = humanSkinHolds({ axillaHeight: 760, stature: 1000 });
  const childChest = child.find((h) => h.bone === "chest")!;
  const childArm = child.find((h) => h.bone === "leftUpperArm")!;
  assert.ok(nclose((childChest.height - childArm.height) / 1.0, (chest.height - left.height) / 1.629, 1e-12));
});
