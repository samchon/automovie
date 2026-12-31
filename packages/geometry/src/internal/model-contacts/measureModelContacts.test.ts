import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose, ulps } from "@automovie/config";
import type { IAutoMovieMesh, IAutoMovieModel, IAutoMovieModelContact, IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieGeometryMeshCrossingQuery } from "../../geometry/intersection/AutoMovieGeometryMeshCrossingQuery";
import { checkFormExpectation } from "../form-check/checkFormExpectation";
import { prepareMeshGapSurface } from "../mesh-separation/prepareMeshGapSurface";
import { measureContactPair } from "./measureContactPair";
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

const model = (parts: IAutoMovieModelPart[]): IAutoMovieModel => ({ id: "geometry", name: "geometry", origin: "imported", parts, materials: [], body: null, asset: null });

const unit: IAutoMovieMesh = box({ x: 0, y: 0, z: 0 }, { x: 1, y: 1, z: 1 });
const a: IAutoMovieModelPart = part("a", { type: "mesh", mesh: unit });
const moved = (x: number): IAutoMovieModelPart => part("b", { type: "mesh", mesh: unit }, { x, y: 0, z: 0 });
const pair = (b: IAutoMovieModelPart): IAutoMovieModelContact => measureModelContacts(model([a, b]), { contact: 1e-6 })[0]!;
/** Whether a gap between faces is the stated one but for the rounding of places below 4 m. */
const close = (x: number, y: number): boolean => nclose(x, y, ulps(4, 8));

describe("measureModelContacts", () => {
  test("places a hundred parts once and surveys only the requested pair", () => {
    let realizations: number = 0;
    const reads: number[] = new Array<number>(100).fill(0);
    const row: IAutoMovieModel = model(reads.map((_, i): IAutoMovieModelPart => {
      const x: number = 4 * i;
      const mesh: IAutoMovieMesh = box({ x, y: 0, z: 0 }, { x: x + 1, y: 1, z: 1 });
      Object.defineProperty(mesh.positions, 0, {
        get(): number {
          ++reads[i]!;
          return x;
        },
      });
      return part(String(i), {
        type: "mesh",
        get mesh(): IAutoMovieMesh {
          ++realizations;
          return mesh;
        },
      });
    }));
    const forward = { part: "2", other: "99", relation: "touching" } as const;
    const reversed = { ...forward, part: "99", other: "2" };
    const requests = [reversed, forward, reversed];
    const check = checkFormExpectation(row, { contact: 0, pairs: requests });
    assert.deepEqual(check.loose, ["box", "hull"]);
    const first = check.findings[0]!.measured;
    assert.deepEqual(first, { ...forward, relation: "apart", gap: 387, inside: 0, otherInside: 0 });
    assert.deepEqual(check.findings, requests.map((expected) => ({
      field: "pairs", subject: "form", expected, measured: first,
    })));
    assert.ok(check.findings.every((f) => f.measured === first));
    // Corner zero starts six triangles. One bounds read, one per triangle
    // for centroid and edges, one per triangle for the lazy gap surface, none for winding.
    const work: number[] = [realizations, reads.filter(Boolean).length, reads[2]!, reads[99]!];
    reads.fill(0);
    realizations = 0;
    assert.deepEqual(checkFormExpectation(row, { contact: 0, pairs: [] }), {
      findings: [], loose: ["box", "hull"],
    });
    work.push(realizations, reads.filter(Boolean).length);
    const switched = checkFormExpectation(row, {
      contact: 3, pairs: [{ part: "42", other: "41", relation: "apart" }],
    });
    assert.deepEqual(switched.findings[0]!.measured, {
      part: "41", other: "42", gap: 3, relation: "touching", inside: 0, otherInside: 0,
    });
    assert.deepEqual(reads.map((n, i) => n ? i : -1).filter((i) => i >= 0), [41, 42]);
    const full = measureModelContacts(row, { contact: 3 });
    assert.equal(full.length, 4950);
    let at = 0;
    for (let i = 0; i < 100; ++i)
      for (let j = i + 1; j < 100; ++j) {
        const gap = (j - i) * 4 - 1;
        assert.deepEqual(full[at++], {
          part: String(i), other: String(j), gap, inside: 0, otherInside: 0,
          relation: gap === 3 ? "touching" : "apart",
        });
      }
    assert.equal(at, full.length);
    assert.deepEqual(work, [100, 2, 13, 13, 100, 0]);
  });

  test("prepares ten nested shells once in both crossing directions", () => {
    let reads: number = 0;
    const shells: IAutoMovieModelPart[] = [];
    for (let r: number = 1; r <= 10; ++r) {
      const mesh = box({ x: -r, y: -r, z: -r }, { x: r, y: r, z: r });
      Object.defineProperty(mesh.positions, 0, {
        get(): number {
          ++reads;
          return -r;
        },
      });
      shells.push(part(String(r), { type: "mesh", mesh }));
    }
    const report = measureModelContacts(model(shells), { contact: 0 });
    assert.equal(report.length, 45);
    let at = 0;
    for (let i = 1; i <= 10; ++i)
      for (let j = i + 1; j <= 10; ++j)
        assert.deepEqual(report[at++], {
          part: String(i), other: String(j), relation: "contained",
          inside: 1, otherInside: 0, gap: j - i,
        });
    assert.equal(at, report.length);
    // Survey and lazy gap surface take 1 + 6 + 6 = 13 reads. Winding adds one
    // for rounding and six for triangle corners. A single crossing snapshot reads six more.
    assert.equal(reads, 10 * (13 + 7 + 6));
  });

  test("crossing pair skips gap surface construction completely", () => {
    const reads: number[] = [0, 0];
    const makeBox = (index: number, min: IAutoMovieVector3, max: IAutoMovieVector3): IAutoMovieModelPart => {
      const m: IAutoMovieMesh = box(min, max);
      Object.defineProperty(m.positions, 0, {
        get(): number {
          ++reads[index]!;
          return min.x;
        },
      });
      return part(index === 0 ? "a" : "b", { type: "mesh", mesh: m });
    };
    const res = measureModelContacts(
      model([
        makeBox(0, { x: 0, y: 0, z: 0 }, { x: 1, y: 1, z: 1 }),
        makeBox(1, { x: 0.75, y: 0.25, z: 0.25 }, { x: 1.25, y: 0.75, z: 0.75 }),
      ]),
      { contact: 1e-6 },
    );
    assert.deepEqual(res, [{ part: "a", other: "b", gap: 0, inside: 1 / 6, otherInside: 1 / 2, relation: "crossing" }]);
    // Each box: 1 bounds + 6 survey + 6 crossing + 7 winding = 20 reads (0 gap-surface reads; eager would add +6 = 26).
    assert.deepEqual(reads, [20, 20]);
  });

  test("agrees with both directed crossing lists at faces, edges and piercings", () => {
    for (const shift of [0, 0.5, 1]) {
      const other = box({ x: shift, y: shift, z: 0 }, { x: 1 + shift, y: 1 + shift, z: 1 });
      const there = AutoMovieGeometryMeshCrossingQuery.measure(unit, other);
      const back = AutoMovieGeometryMeshCrossingQuery.measure(other, unit);
      assert.equal(there.length + back.length > 0, shift !== 1);
      const b = part("b", { type: "mesh", mesh: other });
      for (const parts of [[a, b], [b, a]])
        assert.equal(measureModelContacts(model(parts), { contact: 0 })[0]!.relation,
          there.length + back.length ? "crossing" : "touching");
    }
  });

  test("admits all form parts before an empty or partial contact request", () => {
    const empty = part("unused", { type: "mesh", mesh: { ...unit, indices: [] } });
    const partial = model([a, moved(3), empty]);
    assert.throws(() => checkFormExpectation(partial, { pairs: [], contact: -1 }),
      /nonnegative contact distance/);
    assert.throws(() => checkFormExpectation(partial, { pairs: [], contact: 0 }),
      /model contact part "unused" has no triangle/);
    assert.throws(() => checkFormExpectation(partial, {
      pairs: [{ part: "a", other: "b", relation: "apart" }], contact: 0,
    }), /model contact part "unused" has no triangle/);
    const broken = part("broken", { type: "mesh", mesh: { ...unit, indices: [0, 1] } });
    assert.throws(() => checkFormExpectation(model([empty, broken]), { pairs: [], contact: -1 }),
      /form part "broken"/);
  });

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

  test("measureContactPair tests triangle crossings once per overlapping pair instead of both directions", () => {
    const innerMesh: IAutoMovieMesh = box({ x: 0.25, y: 0.25, z: 0.25 }, { x: 0.75, y: 0.75, z: 0.75 });
    const outerQuery = AutoMovieGeometryMeshCrossingQuery.prepare(unit);
    const innerQuery = AutoMovieGeometryMeshCrossingQuery.prepare(innerMesh);
    let crossingLookups: number = 0;
    const makePlaced = (
      id: string,
      mesh: IAutoMovieMesh,
      low: number[],
      high: number[],
      query: AutoMovieGeometryMeshCrossingQuery,
    ) => ({
      id,
      mesh,
      low,
      high,
      centroids: [[0.5, 0.5, 0.5]],
      areas: [1],
      area: 1,
      surface: prepareMeshGapSurface(mesh, id),
      crossing: () => {
        ++crossingLookups;
        return query;
      },
      winding: () => ({ inside: false, surface: false }),
    });
    const placedA = makePlaced("outer", unit, [0, 0, 0], [1, 1, 1], outerQuery);
    const placedB = makePlaced("inner", innerMesh, [0.25, 0.25, 0.25], [0.75, 0.75, 0.75], innerQuery);
    const res = measureContactPair(placedA, placedB, 1e-6);
    assert.equal(res.relation, "apart");
    // Old measureContactPair checked there.crossing().crosses(here.crossing()) || here.crossing().crosses(there.crossing()) (4 lookups);
    // a single symmetric crossing test looks up each snapshot once (2 lookups).
    assert.equal(crossingLookups, 2, `expected 2 crossing snapshot lookups, got ${crossingLookups}`);
  });
});
