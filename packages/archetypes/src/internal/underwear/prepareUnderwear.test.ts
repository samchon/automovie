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
import type { IUnderwearShell } from "./IUnderwearShell";
import { prepareUnderwear } from "./prepareUnderwear";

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
  assert.deepEqual(prepareUnderwear(empty, { ...both, bottom: "none", top: "none" }), []);
  const wearer: IAutoMovieGarmentWearer = tube();
  for (const key of [
    "leftUpperLeg", "rightUpperLeg", "leftLowerLeg", "rightLowerLeg",
    "leftUpperArm", "rightUpperArm",
  ] as const) {
    const { [key]: missing, ...joints } = wearer.joints;
    assert.ok(missing);
    assert.throws(() => prepareUnderwear({ ...wearer, joints }, both));
  }
});

test("leg coverage changes independently of the chest and follows the wearer's width axis", (): void => {
  const wearer: IAutoMovieGarmentWearer = tube();
  const pair: IUnderwearShell[] = prepareUnderwear(wearer, both);
  assert.equal(pair.length, 2);
  const boxer: IUnderwearShell = piece(pair, "boxerBriefs");
  const bra: IUnderwearShell = piece(pair, "bra");
  const lower: IUnderwearShell[] = prepareUnderwear(wearer, { ...both, bottom: "briefs", top: "none" });
  const upper: IUnderwearShell[] = prepareUnderwear(wearer, { ...both, bottom: "none" });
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
  const raised: IUnderwearShell[] = prepareUnderwear(shortened, both);
  assert.ok(Math.min(...heights(piece(raised, "boxerBriefs"))) > Math.min(...heights(boxer)));
  assert.deepEqual(piece(raised, "bra").sources, bra.sources);
  const rotated: IUnderwearShell[] = prepareUnderwear(tube(true), both);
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
    ...prepareUnderwear(wearer, both),
    ...prepareUnderwear(wearer, { ...both, bottom: "briefs", top: "none" }),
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
  assert.throws(() => prepareUnderwear({ ...wearer, accepts: () => false }, both));
  assert.throws(() => prepareUnderwear({
    ...wearer,
    joints: { ...wearer.joints, rightUpperLeg: wearer.joints.leftUpperLeg! },
  }, both));
  assert.throws(() => prepareUnderwear({
    ...wearer, indices: [...Array.from(wearer.indices), 0, 1, wearer.positions.length / 3],
  }, both));
  assert.throws(() => prepareUnderwear(wearer, { ...both, color: "#zz0000" }));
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
  const shell: IUnderwearShell = piece(prepareUnderwear(wearer, { ...both, top: "none" }), "boxerBriefs");
  assert.equal(new Set(shell.indices).size, shell.sources.length);
  assert.ok(shell.sources.every((id: number): boolean => id < first));
  assert.ok(shell.partners.every((id: number): boolean => id < first));
});

test("a nonfinite skin coordinate cannot hide below the requested cut", (): void => {
  const wearer: IAutoMovieGarmentWearer = tube();
  for (const bad of [NaN, Infinity, -Infinity]) {
    const positions: number[] = Array.from(wearer.positions);
    positions[0] = bad;
    assert.throws(() => prepareUnderwear({ ...wearer, positions }, both));
    assert.throws(() => prepareUnderwear({
      ...wearer,
      joints: { ...wearer.joints, leftUpperArm: { x: 0.18, y: bad, z: 0 } },
    }, both));
  }
});

test("an empty mesh or absent requested chest region rejects the entire pair", (): void => {
  const wearer: IAutoMovieGarmentWearer = tube();
  assert.throws(() => prepareUnderwear({ ...wearer, positions: [], indices: [] }, both));
  const below: IAutoMovieGarmentWearer = {
    ...wearer,
    accepts: (i: number): boolean => wearer.positions[i * 3 + 1]! < 1.1,
  };
  assert.equal(prepareUnderwear(below, { ...both, top: "none" }).length, 1);
  assert.throws(() => prepareUnderwear(below, both));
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
  const base: IUnderwearShell[] = prepareUnderwear(original, both);
  const open: IUnderwearShell[] = prepareUnderwear(split, both);
  const sewn: IUnderwearShell[] = prepareUnderwear({ ...split, physicalVertices }, both);
  const reads: Uint8Array = new Uint8Array(positions.length / 3);
  const oneSide: IUnderwearShell[] = prepareUnderwear({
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
  assert.throws(() => prepareUnderwear({ ...split, physicalVertices }, both));
});

test("both straps keep a finite return over the shoulder without sealing the neck", (): void => {
  const bra: IUnderwearShell = piece(prepareUnderwear(tube(), both), "bra");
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
