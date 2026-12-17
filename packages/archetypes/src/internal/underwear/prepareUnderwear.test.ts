import { nclose } from "@automovie/config";
import type {
  IAutoMovieGarmentWearer,
  IAutoMovieHumanUnderwear,
  IAutoMovieMeshPhysicalVertices,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeUnderwear } from "../../garment/AutoMovieArchetypeUnderwear";
import type { IUnderwearCorrespondence } from "./IUnderwearCorrespondence";
import type { IUnderwearShell } from "./IUnderwearShell";
import { prepareUnderwearOffset } from "./prepareUnderwearOffset";

const both: IAutoMovieHumanUnderwear = {
  bottom: "boxerBriefs",
  top: "bra",
  color: "#8000FF",
};

/** Circular sections every centimetre, optionally turned a quarter turn about Y. */
function tube(turned: boolean = false): IAutoMovieGarmentWearer {
  const positions: number[] = [];
  const indices: number[] = [];
  function point(x: number, y: number, z: number = 0): IAutoMovieVector3 {
    return turned ? { x: z, y, z: -x } : { x, y, z };
  }
  for (let row: number = 0; row <= 120; ++row)
    for (let column: number = 0; column < 32; ++column) {
      const angle: number = Math.PI * column / 16;
      const { x, y, z } = point(0.135 * Math.cos(angle), (40 + row) / 100, 0.135 * Math.sin(angle));
      positions.push(x, y, z);
      if (row === 120) continue;
      const a: number = row * 32 + column;
      const b: number = row * 32 + (column + 1) % 32;
      // Up crossed with increasing azimuth is radial and outward.
      indices.push(a, a + 32, b, b, a + 32, b + 32);
    }
  return {
    positions: Float64Array.from(positions),
    indices: Uint32Array.from(indices),
    joints: {
      leftUpperLeg: point(0.09, 0.9),
      rightUpperLeg: point(-0.09, 0.9),
      leftLowerLeg: point(0.09, 0.45),
      rightLowerLeg: point(-0.09, 0.45),
      leftUpperArm: point(0.18, 1.45),
      rightUpperArm: point(-0.18, 1.45),
    },
  };
}

function piece(pieces: readonly IUnderwearShell[], name: string): IUnderwearShell {
  const result: IUnderwearShell | undefined = pieces.find((part: IUnderwearShell): boolean => part.name === name);
  assert.ok(result);
  return result;
}

function heights(part: IUnderwearShell): number[] {
  return part.sources.map((_: number, i: number): number => part.positions[3 * i + 1]!);
}

test("no garment reads no skin and a requested pair needs its skeletal landmarks", (): void => {
  const empty: IAutoMovieGarmentWearer = {
    joints: {},
    get positions(): number[] { throw new Error("unexpected positions"); },
    get indices(): number[] { throw new Error("unexpected triangles"); },
  };
  assert.deepEqual(AutoMovieArchetypeUnderwear.prepare(empty, { ...both, bottom: "none", top: "none" }), []);
  const wearer: IAutoMovieGarmentWearer = tube();
  for (const key of [
    "leftUpperLeg", "rightUpperLeg", "leftLowerLeg", "rightLowerLeg",
    "leftUpperArm", "rightUpperArm",
  ] as const) {
    const { [key]: missing, ...joints } = wearer.joints;
    assert.ok(missing);
    assert.throws(() => AutoMovieArchetypeUnderwear.prepare({ ...wearer, joints }, both));
  }
});

test("leg coverage changes independently of the chest and follows the wearer's width axis", (): void => {
  const wearer: IAutoMovieGarmentWearer = tube();
  const pair: IUnderwearShell[] = AutoMovieArchetypeUnderwear.prepare(wearer, both);
  assert.equal(pair.length, 2);
  const boxer: IUnderwearShell = piece(pair, "boxerBriefs");
  const bra: IUnderwearShell = piece(pair, "bra");
  const lower: IUnderwearShell[] = AutoMovieArchetypeUnderwear.prepare(wearer, { ...both, bottom: "briefs", top: "none" });
  const upper: IUnderwearShell[] = AutoMovieArchetypeUnderwear.prepare(wearer, { ...both, bottom: "none" });
  assert.equal(lower.length, 1);
  assert.equal(upper.length, 1);
  const brief: IUnderwearShell = piece(lower, "briefs");
  assert.ok(Math.min(...heights(boxer)) < Math.min(...heights(brief)));
  assert.ok(Math.max(...heights(boxer)) < Math.min(...heights(bra)));
  assert.ok(Math.max(...heights(brief)) < Math.min(...heights(bra)));
  assert.deepEqual(piece(upper, "bra").indices, bra.indices);
  const shortened: IAutoMovieGarmentWearer = {
    ...wearer,
    joints: {
      ...wearer.joints,
      leftLowerLeg: { ...wearer.joints.leftLowerLeg!, y: 0.6 },
      rightLowerLeg: { ...wearer.joints.rightLowerLeg!, y: 0.6 },
    },
  };
  const raised: IUnderwearShell[] = AutoMovieArchetypeUnderwear.prepare(shortened, both);
  assert.ok(Math.min(...heights(piece(raised, "boxerBriefs"))) > Math.min(...heights(boxer)));
  assert.deepEqual(piece(raised, "bra").sources, bra.sources);
  const rotated: IUnderwearShell[] = AutoMovieArchetypeUnderwear.prepare(tube(true), both);
  for (const base of pair) {
    const next: IUnderwearShell = piece(rotated, base.name);
    assert.deepEqual(next.indices, base.indices);
    assert.deepEqual(next.sources, base.sources);
    for (let i: number = 0; i < base.positions.length; i += 3) {
      assert.ok(nclose(next.positions[i]!, base.positions[i + 2]!, 1e-12));
      assert.ok(nclose(next.positions[i + 1]!, base.positions[i + 1]!, 1e-12));
      assert.ok(nclose(next.positions[i + 2]!, -base.positions[i]!, 1e-12));
    }
  }
});

test("cuts share real skin edges and preserve outward clearance, winding and linear colour", (): void => {
  const wearer: IAutoMovieGarmentWearer = tube();
  const { positions, indices } = wearer;
  const edges: Set<string> = new Set();
  function edge(a: number, b: number): string {
    return Math.min(a, b) + "/" + Math.max(a, b);
  }
  for (let i: number = 0; i < indices.length; i += 3)
    for (let j: number = 0; j < 3; ++j)
      edges.add(edge(indices[i + j]!, indices[i + (j + 1) % 3]!));
  for (const shell of [
    ...AutoMovieArchetypeUnderwear.prepare(wearer, both),
    ...AutoMovieArchetypeUnderwear.prepare(wearer, { ...both, bottom: "briefs", top: "none" }),
  ]) {
    const { sources, partners, blends, colors, positions: p, indices: faces } = shell;
    assert.equal(p.length, 3 * sources.length);
    assert.equal(colors.length, p.length);
    assert.equal(partners.length, sources.length);
    assert.equal(blends.length, sources.length);
    assert.ok(colors.every((v: number): boolean => v >= 0 && v <= 1));
    assert.equal(faces.length % 3, 0);
    assert.equal(new Set(faces).size, sources.length);
    const anchors: Set<string> = new Set();
    let clipped: number = 0;
    let dyed: number = 0;
    for (let i: number = 0; i < sources.length; ++i) {
      const a: number = sources[i]!;
      const b: number = partners[i]!;
      const f: number = blends[i]!;
      anchors.add(edge(a, b));
      if (a === b) assert.equal(f, 0);
      else {
        assert.ok(f > 0 && f < 1 && edges.has(edge(a, b)));
        ++clipped;
      }
      function at(k: number): number {
        const x: number = positions[3 * a + k]!;
        return x + f * (positions[3 * b + k]! - x);
      }
      const dx: number = p[3 * i]! - at(0);
      const dy: number = p[3 * i + 1]! - at(1);
      const dz: number = p[3 * i + 2]! - at(2);
      // The cylinder normal is horizontal and points away from the Y axis.
      assert.ok(nclose(Math.hypot(dx, dy, dz), 0.002, 1e-12));
      assert.ok(dx * at(0) + dz * at(2) > 0);
      // IEC 61966-2-1 decoding of sRGB 128, before the contrasting trim.
      if (nclose(colors[3 * i]!, 0.21586050011389926, 1e-12)) {
        assert.equal(colors[3 * i + 1], 0);
        assert.ok(nclose(colors[3 * i + 2]!, 1, 1e-12));
        ++dyed;
      }
    }
    assert.equal(anchors.size, sources.length);
    assert.ok(clipped > 0 && dyed > 0 && dyed < sources.length);
    for (let i: number = 0; i < faces.length; i += 3) {
      const a: number = 3 * faces[i]!;
      const b: number = 3 * faces[i + 1]!;
      const c: number = 3 * faces[i + 2]!;
      const by: number = p[b + 1]! - p[a + 1]!;
      const cy: number = p[c + 1]! - p[a + 1]!;
      const nx: number = by * (p[c + 2]! - p[a + 2]!) - cy * (p[b + 2]! - p[a + 2]!);
      const nz: number = cy * (p[b]! - p[a]!) - by * (p[c]! - p[a]!);
      assert.ok(nx * p[a]! + nz * p[a + 2]! > 0, shell.name + " face " + i / 3);
    }
  }
});

test("an excluded surface, collapsed width or damaged triangle cannot produce a garment", (): void => {
  const wearer: IAutoMovieGarmentWearer = tube();
  assert.throws(() => AutoMovieArchetypeUnderwear.prepare({ ...wearer, accepts: () => false }, both));
  assert.throws(() => AutoMovieArchetypeUnderwear.prepare({
    ...wearer,
    joints: { ...wearer.joints, rightUpperLeg: wearer.joints.leftUpperLeg! },
  }, both));
  assert.throws(() => AutoMovieArchetypeUnderwear.prepare({
    ...wearer, indices: [...Array.from(wearer.indices), 0, 1, wearer.positions.length / 3],
  }, both));
  assert.throws(() => AutoMovieArchetypeUnderwear.prepare(wearer, { ...both, color: "#zz0000" }));
});

test("a triangle touching the belt only at a point or edge contributes no orphan anchors", (): void => {
  const skin: IAutoMovieGarmentWearer = tube();
  const positions: number[] = Array.from(skin.positions,
    (v: number, i: number): number => i % 3 === 1 ? v - 0.9 : v);
  const first: number = positions.length / 3;
  // Hips at zero, shoulders at one metre. The horizontal belt boundary
  // is exactly 205 mm high. Neither outside patch encloses garment area.
  positions.push(
    0, 0.205, 0.14, -0.01, 0.22, 0.14, 0.01, 0.22, 0.14,
    0, 0.205, -0.14, 0.01, 0.205, -0.14, 0, 0.22, -0.14,
  );
  const wearer: IAutoMovieGarmentWearer = {
    positions,
    indices: [
      ...Array.from(skin.indices),
      first, first + 2, first + 1, first + 3, first + 5, first + 4,
    ],
    joints: {
      leftUpperLeg: { x: 0.09, y: 0, z: 0 },
      rightUpperLeg: { x: -0.09, y: 0, z: 0 },
      leftLowerLeg: { x: 0.09, y: -0.45, z: 0 },
      rightLowerLeg: { x: -0.09, y: -0.45, z: 0 },
      leftUpperArm: { x: 0.18, y: 1, z: 0 },
      rightUpperArm: { x: -0.18, y: 1, z: 0 },
    },
  };
  const shell: IUnderwearShell = piece(AutoMovieArchetypeUnderwear.prepare(wearer, { ...both, top: "none" }), "boxerBriefs");
  assert.equal(new Set(shell.indices).size, shell.sources.length);
  assert.ok(shell.sources.every((id: number): boolean => id < first));
  assert.ok(shell.partners.every((id: number): boolean => id < first));
});

test("a nonfinite skin coordinate cannot hide below the requested cut", (): void => {
  const wearer: IAutoMovieGarmentWearer = tube();
  for (const bad of [NaN, Infinity, -Infinity]) {
    const positions: number[] = Array.from(wearer.positions);
    positions[0] = bad;
    assert.throws(() => AutoMovieArchetypeUnderwear.prepare({ ...wearer, positions }, both));
    assert.throws(() => AutoMovieArchetypeUnderwear.prepare({
      ...wearer,
      joints: { ...wearer.joints, leftUpperArm: { x: 0.18, y: bad, z: 0 } },
    }, both));
  }
});

test("an empty mesh or absent requested chest region rejects the entire pair", (): void => {
  const wearer: IAutoMovieGarmentWearer = tube();
  assert.throws(() => AutoMovieArchetypeUnderwear.prepare({ ...wearer, positions: [], indices: [] }, both));
  const below: IAutoMovieGarmentWearer = {
    ...wearer,
    accepts: (i: number): boolean => wearer.positions[i * 3 + 1]! < 1.1,
  };
  assert.equal(AutoMovieArchetypeUnderwear.prepare(below, { ...both, top: "none" }).length, 1);
  assert.throws(() => AutoMovieArchetypeUnderwear.prepare(below, both));
});

test("a split cylinder regains its shared cut and outward normals only at declared seams", (): void => {
  const original: IAutoMovieGarmentWearer = tube();
  const first: number = original.positions.length / 3;
  const positions: number[] = Array.from(original.positions);
  const physicalVertices: IAutoMovieMeshPhysicalVertices = {
    sources: [],
    vertices: new Array<number | null>(first).fill(null),
  };
  // Separate the last strip from the first along the +X generator.
  // Each copy uses a different table slot for the same source point.
  for (let i: number = 0; i < first; i += 32) {
    positions.push(positions[3 * i]!, positions[3 * i + 1]!, positions[3 * i + 2]!);
    physicalVertices.vertices[i] = physicalVertices.sources.length;
    physicalVertices.vertices.push(physicalVertices.sources.length + 1);
    physicalVertices.sources.push({ domain: "side", id: i }, { domain: "side", id: i });
  }
  const indices: number[] = Array.from(original.indices, (id: number, i: number): number =>
    Math.floor(i / 6) % 32 === 31 && id % 32 === 0 ? first + id / 32 : id);
  const split: IAutoMovieGarmentWearer = { ...original, positions, indices };
  const base: IUnderwearShell[] = AutoMovieArchetypeUnderwear.prepare(original, both);
  const open: IUnderwearShell[] = AutoMovieArchetypeUnderwear.prepare(split, both);
  const fit: AutoMovieArchetypeUnderwear.IFit =
    AutoMovieArchetypeUnderwear.prepareFit({ ...split, physicalVertices }, both);
  const sewn: IUnderwearShell[] = fit.shells;
  const stride: number = positions.length / 3;
  for (const shell of sewn) {
    const binding: IUnderwearCorrespondence = fit.correspondence.get(shell)!;
    assert.equal(binding.stride, stride);
    const patterns: Set<number> = new Set();
    let cuts: number = 0;
    for (let i: number = 0; i < shell.sources.length; ++i) {
      const physical: number = shell.sources[i]! * stride + shell.partners[i]!;
      assert.equal(binding.render.get(physical), i);
      const group: readonly number[] = binding.patterns.get(physical) ?? [physical];
      for (const key of group) {
        assert.equal(binding.welded.get(key) ?? key, physical);
        assert.ok(!patterns.has(key));
        patterns.add(key);
      }
      if (group.length === 1) continue;
      assert.equal(group.length, 2);
      assert.ok(group.includes(physical));
      assert.ok(group.includes((first + shell.sources[i]! / 32) * stride + first + shell.partners[i]! / 32));
      if (shell.sources[i] !== shell.partners[i]) ++cuts;
    }
    assert.ok(cuts > 0);
    assert.equal(patterns.size, piece(open, shell.name).sources.length);
  }
  const reads: Uint8Array = new Uint8Array(positions.length / 3);
  const oneSide: IUnderwearShell[] = AutoMovieArchetypeUnderwear.prepare({
    ...split, physicalVertices,
    accepts: (i: number): boolean => {
      ++reads[i]!;
      return i >= first || i % 32 !== 0;
    },
  }, both);
  for (const expected of base) {
    assert.ok(piece(open, expected.name).sources.length > expected.sources.length);
    for (const pieces of [sewn, oneSide]) {
      const joined: IUnderwearShell = piece(pieces, expected.name);
      assert.equal(joined.indices.length, expected.indices.length);
      for (let i: number = 0; i < joined.indices.length; ++i)
        assert.equal(joined.indices[i], expected.indices[i]);
      assert.equal(joined.positions.length, expected.positions.length);
      for (let i: number = 0; i < joined.positions.length; ++i)
        assert.ok(nclose(joined.positions[i]!, expected.positions[i]!, 1e-12));
    }
  }
  assert.equal(Math.max(...reads), 1);
  positions[3 * first] = positions[3 * first]! + 0.001;
  assert.throws(() => AutoMovieArchetypeUnderwear.prepare({ ...split, physicalVertices }, both));
});

test("an unused copy of a seam point is validated and resolved but never cut", (): void => {
  const base: IAutoMovieGarmentWearer = tube();
  const positions: number[] = Array.from(base.positions);
  const row: number = 50 * 32;
  const vertices: (number | null)[] = new Array<number | null>(positions.length / 3).fill(null);
  vertices[row] = 0;
  vertices.push(0);
  positions.push(...positions.slice(3 * row, 3 * row + 3));
  const y: string = String(positions.length - 2);
  let reads: number = 0;
  AutoMovieArchetypeUnderwear.prepare({
    ...base,
    positions: new Proxy(positions, {
      get(target: number[], key: string | symbol): unknown {
        if (key === y) ++reads;
        return Reflect.get(target, key);
      },
    }),
    physicalVertices: { vertices, sources: [{ domain: "side", id: row }] },
  }, both);
  assert.equal(reads, 2);
});

test("both straps keep a finite return over the shoulder without sealing the neck", (): void => {
  const bra: IUnderwearShell = piece(AutoMovieArchetypeUnderwear.prepare(tube(), both), "bra");
  // The tube continues above the shoulders. At the high return a closed
  // neck would include the front centre, while pinched straps reach no row.
  for (const level of [1.5, 1.54]) {
    const sections: Set<number> = new Set();
    for (let i: number = 0; i < bra.positions.length; i += 3) {
      const x: number = bra.positions[i]!;
      if (!nclose(bra.positions[i + 1]!, level, 1e-12)) continue;
      assert.ok(Math.abs(x) > 0.08);
      sections.add(Math.sign(x));
    }
    assert.equal(sections.size, 2);
  }
});

test("reusing normal storage across opposite poses cannot retain a previous normal", (): void => {
  const scratch: Float64Array = new Float64Array(12).fill(NaN);
  const shell: IUnderwearShell = {
    name: "patch", sources: [0, 1, 2], partners: [0, 1, 2], blends: [0, 0, 0],
    positions: [], colors: new Array<number>(9).fill(1), indices: [0, 1, 2],
  };
  for (const side of [1, -1, 1]) {
    shell.positions = [0, 0, 0, 1, 0, 0, 0, side, 0];
    AutoMovieArchetypeUnderwear.offset(shell, scratch);
    for (const i of [2, 5, 8])
      assert.ok(nclose(shell.positions[i]!, 0.002 * side, 1e-14));
  }
  assert.throws(() => AutoMovieArchetypeUnderwear.offset(shell, new Float64Array(8)), RangeError);
});

test("a concave fold narrower than the offset keeps its lips ordered", (): void => {
  // Inward faces on a 60-degree circular arc. Translating each vertex
  // along the exact radial normal would pass the axis and reverse the arc.
  const anchors: number[] = [];
  const indices: number[] = [];
  for (let column: number = -2; column <= 2; ++column) {
    const angle: number = column * Math.PI / 12;
    const a: number = anchors.length / 3;
    for (const y of [0, 0.001])
      anchors.push(0.0018 * Math.cos(angle), y, 0.0018 * Math.sin(angle));
    if (column < 2) indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
  }
  const positions: number[] = anchors.slice();
  const sources: number[] = Array.from({ length: 10 }, (_, i: number): number => i);
  AutoMovieArchetypeUnderwear.offset({
    name: "fold", positions, indices, sources, partners: sources,
    blends: new Array<number>(10).fill(0), colors: new Array<number>(30).fill(1),
  });
  for (let i: number = 0; i < positions.length; i += 3) {
    const x: number = positions[i]! - anchors[i]!;
    const y: number = positions[i + 1]! - anchors[i + 1]!;
    const z: number = positions[i + 2]! - anchors[i + 2]!;
    assert.ok(nclose(Math.hypot(x, y, z), 0.002, 1e-14));
    assert.ok(-(x * anchors[i]! + z * anchors[i + 2]!) / 0.0018 > 0.0005);
    if (i >= 6) assert.ok(positions[i + 2]! > positions[i - 4]!);
  }
});

test("a crease sharper than the offset stays unturned and within the standoff", (): void => {
  // Inward faces on a 120-degree arc of 1 mm radius. Relaxed 2 mm
  // directions still cross near the axis, so some displacement must shorten.
  const anchors: number[] = [];
  const indices: number[] = [];
  for (let column: number = -4; column <= 4; ++column) {
    const angle: number = column * Math.PI / 12;
    const a: number = anchors.length / 3;
    for (const y of [0, 0.001])
      anchors.push(0.001 * Math.cos(angle), y, 0.001 * Math.sin(angle));
    if (column < 4) indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
  }
  const positions: number[] = anchors.slice();
  const sources: number[] = Array.from({ length: 18 }, (_, i: number): number => i);
  AutoMovieArchetypeUnderwear.offset({
    name: "crease", positions, indices, sources, partners: sources,
    blends: new Array<number>(18).fill(0), colors: new Array<number>(54).fill(1),
  });
  function cross(p: readonly number[], i: number): number[] {
    const a: number = 3 * indices[i]!;
    const b: number = 3 * indices[i + 1]!;
    const c: number = 3 * indices[i + 2]!;
    const u: number[] = [0, 1, 2].map((k: number): number => p[b + k]! - p[a + k]!);
    const v: number[] = [0, 1, 2].map((k: number): number => p[c + k]! - p[a + k]!);
    return [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
  }
  const normals: number[] = new Array<number>(anchors.length).fill(0);
  for (let i: number = 0; i < indices.length; i += 3) {
    const before: number[] = cross(anchors, i);
    const after: number[] = cross(positions, i);
    assert.ok(before[0]! * after[0]! + before[1]! * after[1]! + before[2]! * after[2]! > 0, "face " + i / 3);
    for (let j: number = i; j < i + 3; ++j)
      for (let k: number = 0; k < 3; ++k) normals[3 * indices[j]! + k]! += before[k]!;
  }
  let shortened: number = 0;
  for (let i: number = 0; i < positions.length; i += 3) {
    const d: number[] = [0, 1, 2].map((k: number): number => positions[i + k]! - anchors[i + k]!);
    const n: number = Math.hypot(normals[i]!, normals[i + 1]!, normals[i + 2]!);
    const gap: number = (d[0]! * normals[i]! + d[1]! * normals[i + 1]! + d[2]! * normals[i + 2]!) / n;
    const length: number = Math.hypot(d[0]!, d[1]!, d[2]!);
    assert.ok(gap >= 0.0005 - 1e-15 && length <= 0.002 + 1e-15);
    if (length < 0.002 - 1e-9) ++shortened;
  }
  assert.ok(shortened > 0);
});

/**
 * Two walls of 4 by 4 Float32 anchors on a 1 mm grid, the near one facing +Z
 * and the far one facing it from `gap` above.
 */
function walls(gap: number, origin: readonly [number, number, number]): IUnderwearShell {
  const positions: number[] = [];
  const indices: number[] = [];
  for (const [depth, near] of [[0, true], [gap, false]] as const) {
    const first: number = positions.length / 3;
    for (let i: number = 0; i < 4; ++i)
      for (let j: number = 0; j < 4; ++j)
        positions.push(Math.fround(origin[0] + i / 1000), Math.fround(origin[1] + j / 1000),
          Math.fround(origin[2] + depth));
    for (let i: number = 0; i < 3; ++i)
      for (let j: number = 0; j < 3; ++j) {
        const a: number = first + 4 * i + j;
        if (near) indices.push(a, a + 4, a + 1, a + 1, a + 4, a + 5);
        else indices.push(a, a + 1, a + 4, a + 1, a + 5, a + 4);
      }
  }
  const sources: number[] = Array.from({ length: 32 }, (_, i: number): number => i);
  return {
    name: "walls", positions, indices, sources, partners: sources,
    blends: new Array<number>(32).fill(0), colors: new Array<number>(96).fill(1),
  };
}

/** Each vertex's displacement toward the other wall, near wall first. */
function depths(shell: IUnderwearShell, anchors: readonly number[]): number[] {
  const result: number[] = [];
  for (let i: number = 0; i < 96; i += 3) {
    assert.ok(nclose(shell.positions[i]!, anchors[i]!, 1e-15));
    assert.ok(nclose(shell.positions[i + 1]!, anchors[i + 1]!, 1e-15));
    result.push((i < 48 ? 1 : -1) * (shell.positions[i + 2]! - anchors[i + 2]!));
  }
  return result;
}

test("facing walls closer than both offsets share the gap and keep their floors once those meet", (): void => {
  // Head on, each wall closes 2 mm while the gap closes twice that, so
  // additive CCD stops at 0.9 of the gap: each wall at 0.45 gap. A wall
  // then stands halfway between its 0.5 mm floor and that contact, or at
  // the floor when the contact lies below it. Walls farther apart than both
  // offsets never meet and keep the design distance.
  for (const gap of [0.0041, 0.0039, 0.003, 0.0015, 0.001, 0.0008]) {
    const shell: IUnderwearShell = walls(gap, [0, 0, 0]);
    const anchors: number[] = shell.positions.slice();
    AutoMovieArchetypeUnderwear.offset(shell);
    const expected: number = gap > 0.004 ? 0.002 : Math.max(0.0005, (0.0005 + 0.45 * gap) / 2);
    const result: number[] = depths(shell, anchors);
    for (const depth of result) assert.ok(nclose(depth, expected, 1e-8), gap + ": " + depth);
    // Walls with room stay apart. Floors 1 mm apart meet, and 0.8 mm apart
    // cross by 0.2 mm; both stay so for the coverage check to report.
    assert.equal(Math.max(...result.slice(0, 16)) + Math.max(...result.slice(16)) < gap, gap > 0.001);
  }
});

test("a vertex held at its floor keeps the minimum standoff after Float32 conversion", (): void => {
  // At Z = -1.5 m, Float32 spacing is 0.12 µm and a plain 0.5 mm floor on
  // either wall rounds to 0.49996 mm.
  const shell: IUnderwearShell = walls(0.0008, [1.7, 1.3, -1.5]);
  const anchors: number[] = shell.positions.slice();
  AutoMovieArchetypeUnderwear.offset(shell);
  const rounded: IUnderwearShell = { ...shell, positions: shell.positions.map(Math.fround) };
  for (const depth of depths(rounded, anchors)) assert.ok(depth >= 0.0005 && depth < 0.0005 + 1e-6, String(depth));
});

test("a ridge at its floor stands the minimum above every triangle its course can clear", (): void => {
  // The near wall of `walls` bends into a ridge along x = 1 mm whose sides
  // fall at the given angle, 0.8 mm under the far wall, so contact holds the
  // ridge at its floor. Inner ridge vertices rise straight up between three
  // triangles of each side. A 0.5 mm rise along the vertex normal would stand
  // only 0.5 cos(30°) mm above 30-degree sides; clearing them takes
  // 0.5 / cos(30°) mm, and a triangle's height above its anchors' plane is
  // linear across it. 80-degree sides would take 2.9 mm, more than the 2 mm
  // course, so the ridge keeps the 0.5 mm vertex floor and stays free to fall.
  for (const degrees of [30, 80]) {
    const shell: IUnderwearShell = walls(0.0008, [0, 0, 0]);
    const slope: number = Math.tan(degrees * Math.PI / 180);
    for (let v: number = 0; v < 16; ++v)
      shell.positions[3 * v + 2] = Math.fround(-slope * Math.abs(Math.floor(v / 4) - 1) / 1000);
    const anchors: number[] = shell.positions.slice();
    AutoMovieArchetypeUnderwear.offset(shell);
    const layer: number[] = shell.positions.map(Math.fround);
    const rise: number = degrees === 30 ? 0.0005 / Math.cos(Math.PI / 6) : 0.0005;
    for (const v of [5, 6]) {
      assert.ok(nclose(layer[3 * v]!, anchors[3 * v]!, 1e-12) && nclose(layer[3 * v + 1]!, anchors[3 * v + 1]!, 1e-12));
      assert.ok(nclose(layer[3 * v + 2]! - anchors[3 * v + 2]!, rise, 1e-8), degrees + ": " + v);
    }
    if (degrees === 80) continue;
    for (let i: number = 0; i < 54; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k: number): number => 3 * shell.indices[i + k]!);
      const u: number[] = [0, 1, 2].map((k: number): number => anchors[b! + k]! - anchors[a! + k]!);
      const w: number[] = [0, 1, 2].map((k: number): number => anchors[c! + k]! - anchors[a! + k]!);
      const n: number[] = [u[1]! * w[2]! - u[2]! * w[1]!, u[2]! * w[0]! - u[0]! * w[2]!, u[0]! * w[1]! - u[1]! * w[0]!];
      const length: number = Math.hypot(n[0]!, n[1]!, n[2]!);
      for (const corner of [a!, b!, c!]) {
        const height: number = [0, 1, 2].reduce((sum: number, k: number): number =>
          sum + (layer[corner + k]! - anchors[a! + k]!) * n[k]! / length, 0);
        assert.ok(height >= 0.0005, "face " + i / 3 + ": " + height);
      }
    }
  }
});

test("an anchor beside a cut follows its complete skin fan", (): void => {
  // The cloth keeps only the XY panel at the corner, whose skin fan also
  // holds a tilted panel the cut leaves outside the garment.
  const skin: number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0, -1, 0, 1];
  const shell: IUnderwearShell = {
    name: "corner", positions: [0, 0, 0, 0.8, 0, 0, 0, 1, 0], indices: [0, 1, 2],
    sources: [0, 0, 2], partners: [0, 1, 2], blends: [0, 0.8, 0], colors: new Array<number>(9).fill(1),
  };
  prepareUnderwearOffset({ joints: {}, positions: skin, indices: [0, 1, 2, 0, 2, 3] }, [shell], undefined)(skin, shell);
  // Area-weighted normals (0, 0, 1) and (1, 0, 1) of the two skin panels.
  for (const i of [0, 6]) {
    assert.ok(nclose(shell.positions[i]!, 0.002 / Math.sqrt(5), 1e-14));
    assert.ok(nclose(shell.positions[i + 2]!, 0.004 / Math.sqrt(5), 1e-14));
  }
});

test("a bound fit replays neutral and rotated cuts without rereading triangles", (): void => {
  const base: IAutoMovieGarmentWearer = tube();
  const fit: AutoMovieArchetypeUnderwear.IFit = AutoMovieArchetypeUnderwear.prepareFit(base, both);
  const neutral: IUnderwearShell[] = AutoMovieArchetypeUnderwear.prepare(base, both);
  assert.deepEqual(fit.shells, neutral);
  const turned: IAutoMovieGarmentWearer = tube(true);
  const rotated: IUnderwearShell[] = AutoMovieArchetypeUnderwear.prepare(turned, both);
  assert.ok(base.indices instanceof Uint32Array);
  base.indices.fill(0);
  for (const [pose, expected] of [[turned, rotated], [base, neutral]] as const)
    for (const shell of fit.shells) {
      for (let i: number = 0; i < shell.positions.length; ++i) {
        const row: number = Math.floor(i / 3);
        const a: number = pose.positions[3 * shell.sources[row]! + i % 3]!;
        const b: number = pose.positions[3 * shell.partners[row]! + i % 3]!;
        shell.positions[i] = a + (b - a) * shell.blends[row]!;
      }
      fit.offset(pose.positions, shell);
      const reference: IUnderwearShell = piece(expected, shell.name);
      for (let i: number = 0; i < shell.positions.length; ++i)
        assert.ok(nclose(shell.positions[i]!, reference.positions[i]!, 1e-12));
    }
});

test("a cut follows the posed skin fan beyond the cloth edge", (): void => {
  // The cut crosses an XY panel at x = 0.8. Only its far endpoint
  // touches a second panel whose outward normal is +X.
  const skin: number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0, 1, 0, 1];
  const shell: IUnderwearShell = {
    name: "cut", positions: [], indices: [0, 1, 2], sources: [0, 0, 2],
    partners: [0, 1, 2], blends: [0, 0.8, 0], colors: new Array<number>(9).fill(1),
  };
  const apply = prepareUnderwearOffset({
    joints: {}, positions: skin, indices: [0, 1, 2, 1, 3, 4],
  }, [shell], undefined);
  for (const depth of [1, 2, 1]) {
    skin[14] = depth;
    shell.positions = [0, 0, 0, 0.8, 0, 0, 0, 1, 0];
    apply(skin, shell);
    const x: number = 0.8 * depth / Math.hypot(depth, 1);
    const z: number = 0.2 + 0.8 / Math.hypot(depth, 1);
    const scale: number = 0.002 / Math.hypot(x, z);
    assert.ok(nclose(shell.positions[3]!, 0.8 + x * scale, 1e-14));
    assert.ok(nclose(shell.positions[5]!, z * scale, 1e-14));
    assert.ok(nclose(shell.positions[2]!, 0.002, 1e-14));
  }
  assert.throws(() => apply(skin, { ...shell }));
  assert.throws(() => apply(skin.slice(3), shell));
});

test("invalid source ids cannot alias one another through a serialized seam key", (): void => {
  const skin: IAutoMovieGarmentWearer = tube();
  const vertices: (number | null)[] = new Array<number | null>(skin.positions.length / 3).fill(null);
  vertices[0] = 0;
  for (const id of [NaN, 1.5, -1, Number.MAX_SAFE_INTEGER + 1])
    assert.throws(() => AutoMovieArchetypeUnderwear.prepare({
      ...skin,
      physicalVertices: { vertices, sources: [{ domain: "join", id }] },
    }, both));
});

test("collapsed faces cannot conceal an invalid third index", (): void => {
  const skin: IAutoMovieGarmentWearer = tube();
  for (const bad of [-1, 0.5, Infinity, NaN, skin.positions.length / 3])
    assert.throws(() => AutoMovieArchetypeUnderwear.prepare({
      ...skin, indices: [...Array.from(skin.indices), 0, 0, bad],
    }, both));
});
