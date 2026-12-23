import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareHumanSkinTargetShape } from "../skin-rig/prepareHumanSkinTargetShape";
import { createHumanSkinTubeFace } from "../test/skin-rig/createHumanSkinTubeFace";
import { humanBodyTemplateNormals } from "../body-weights/humanBodyTemplateNormals";
import { humanEyelidPortBand } from "../head/eyelid-port/humanEyelidPortBand";
import { prepareHumanFaceUnitRegion } from "./prepareHumanFaceUnitRegion";
import { prepareHumanFaceUnitTargets } from "./prepareHumanFaceUnitTargets";
import { prepareHumanThinPlateSpline } from "../thin-plate-spline/prepareHumanThinPlateSpline";
import { bindHumanFaceUnits } from "./bindHumanFaceUnits";
import { carryHumanFaceUnits } from "./carryHumanFaceUnits";
import { decodeHumanFaceUnits } from "./decodeHumanFaceUnits";
import { fanHumanFacePolygons } from "./fanHumanFacePolygons";
import { HUMAN_FACE_UNITS_HM08 } from "./HUMAN_FACE_UNITS_HM08";
import type { IHumanFaceUnits } from "./IHumanFaceUnits";
import type { IHumanFaceUnitsFollowers } from "./IHumanFaceUnitsFollowers";
import type { IHumanFaceUnitsSubdivision } from "./IHumanFaceUnitsSubdivision";
import { prepareHumanFaceUnitTransfer } from "./prepareHumanFaceUnitTransfer";
import { subdivideHumanFaceUnits } from "./subdivideHumanFaceUnits";

const UNITS: IHumanFaceUnits = decodeHumanFaceUnits(HUMAN_FACE_UNITS_HM08);
const COUNT: number = UNITS.teethStart;
const LANDMARKS: (readonly number[])[] = [...UNITS.landmarks.values()];

/** HM08's region as a skin: its positions, its polygons fanned into triangles. */
const skin = (warp: (p: readonly number[]) => number[]) => {
  const positions: number[] = [];
  for (let v: number = 0; v < COUNT; ++v)
    positions.push(
      ...warp([
        UNITS.positions[3 * v]!,
        UNITS.positions[3 * v + 1]!,
        UNITS.positions[3 * v + 2]!,
      ]),
    );
  const indices: number[] = [];
  for (let f: number = 0; f + 1 < UNITS.polygonStarts.length; ++f) {
    const start: number = UNITS.polygonStarts[f]!;
    for (let k: number = start + 1; k + 1 < UNITS.polygonStarts[f + 1]!; ++k)
      indices.push(
        UNITS.polygons[start]!,
        UNITS.polygons[k]!,
        UNITS.polygons[k + 1]!,
      );
  }
  return {
    positions,
    normals: Array.from(
      humanBodyTemplateNormals(Float64Array.from(positions), indices),
    ),
    indices,
    coincident: Int32Array.from({ length: COUNT }, (_, v: number): number => v),
  };
};

/** HM08's region outside its oral cavity, the vertices a skin binds. */
const VERTICES: Int32Array = Int32Array.from(
  { length: COUNT },
  (_, v: number): number => v,
).filter((v: number): boolean => (UNITS.flags[v]! & 1) === 0);

/**
 * HM08's own binding classes, read from its MPFB2 weights: every vertex names
 * its side of the mouth, and a lid vertex its lid.
 */
const CLASSES: Uint8Array = Uint8Array.from(
  VERTICES,
  (v: number): number =>
    (UNITS.jaw[v]! >= 0.5 ? 3 : 1) |
    (UNITS.upperLid[v]! > UNITS.lowerLid[v]! ? 4 : 0) |
    (UNITS.lowerLid[v]! > UNITS.upperLid[v]! ? 8 : 0),
);

const NO_FOLLOWERS: IHumanFaceUnitsFollowers = {
  vertices: new Int32Array(0),
  starts: Int32Array.of(0),
  leaders: new Int32Array(0),
  weights: new Float64Array(0),
};

describe("carryHumanFaceUnits", (): void => {
  test.each([false, true])("the generated eye lining excludes donor motion without a port (bound %s)", (bound: boolean): void => {
    const { faceLandmarks } = createHumanSkinTubeFace();
    const owners: string[] = ["head.mass", "eye.left", "eye.right"];
    const coordinates: number[] = [0, 0, 0, 1, 1, 0, 2, 1, 0, 1, 0, 0];
    const region: ReturnType<typeof prepareHumanFaceUnitRegion> = prepareHumanFaceUnitRegion({
      positions: Array.from({ length: 4 }, (): number[] => [0.09, 1.565, 0.032]).flat(),
      normals: Array.from({ length: 4 }, (): number[] => [1, 0, 0]).flat(),
      // A surface without triangles leaves HM08's region where its landmarks do.
      indices: [],
      coordinates, owners,
      palette: ["head"],
      boneIndices: new Uint8Array(16),
      weights: Array.from({ length: 4 }, (): number[] => [1, 0, 0, 0]).flat(),
      rimSides: new Int8Array(4),
      coincident: Int32Array.of(0, 1, 2, 3),
      lipContact: (): number => faceLandmarks.stomion[1]!,
      landmarks: faceLandmarks,
    });
    const targets = prepareHumanFaceUnitTargets({
      region, followers: NO_FOLLOWERS, coincident: Int32Array.of(0, 1, 2, 3),
      coordinates, owners, influence: bound ? new Map([[3, 0.5]]) : undefined,
      keep: (name: string): boolean => name === "cheekPuff",
    });
    assert.ok(targets.length > 0);
    for (const target of targets) {
      assert.ok(target.indices!.includes(0));
      assert.ok(!target.indices!.includes(1) && !target.indices!.includes(2));
      assert.equal(target.indices!.includes(3), bound);
    }
  });

  test.each([false, true])("a donor moves only the free part of the orbit (bound %s)", (bound: boolean): void => {
    const { faceLandmarks }: ReturnType<typeof createHumanSkinTubeFace> = createHumanSkinTubeFace();
    const owners: string[] = ["trunk", humanEyelidPortBand("eye.pocket"), "eye.pocket"];
    const coordinates: number[] = [
      0, 0, 0, 1, 1, 0, 1, 2, 0, 1, 3, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0,
    ];
    const positions: number[] = Array.from({ length: 7 }, (): number[] => [0.09, 1.565, 0.032]).flat();
    const region: ReturnType<typeof prepareHumanFaceUnitRegion> = prepareHumanFaceUnitRegion({
      positions, coordinates, owners,
      normals: Array.from({ length: 7 }, (): number[] => [1, 0, 0]).flat(),
      indices: [],
      palette: ["head"],
      boneIndices: new Uint8Array(28),
      weights: Array.from({ length: 7 }, (): number[] => [1, 0, 0, 0]).flat(),
      rimSides: new Int8Array(7),
      coincident: Int32Array.of(0, 1, 2, 3, 4, 4, 6),
      lipContact: (): number => faceLandmarks.stomion[1]!,
      landmarks: faceLandmarks,
    });
    // A host receives a quarter of its donor motion from a harmonic
    // cover of three quarters. The shelf is fixed even at its outer end.
    const influence: Map<number, number> | undefined = bound
      ? new Map([[0, 0.75], [1, 1], [2, 1], [3, 1], [4, 0]])
      : undefined;
    const targets: ReturnType<typeof prepareHumanFaceUnitTargets> = prepareHumanFaceUnitTargets({
      region,
      followers: NO_FOLLOWERS,
      coincident: Int32Array.of(0, 1, 2, 3, 4, 4, 6),
      coordinates,
      owners,
      influence,
      keep: (name: string): boolean => name === "jawOpen" || name === "cheekPuff",
    });
    assert.ok(targets.length > 0);
    for (const target of targets) {
      function magnitude(v: number): number {
        const k: number = target.indices!.indexOf(v);
        return k === -1 ? 0 : Math.hypot(...target.positions.slice(3 * k, 3 * k + 3));
      }
      const free: number = magnitude(6);
      assert.ok(free > 0);
      const kept: number = magnitude(0) / free;
      assert.ok(
        Math.abs(kept - (bound ? 0.25 : 1)) < 1e-10,
        `${target.name} keeps ${kept} of the donor shift`,
      );
      assert.ok(magnitude(4) < 1e-12 && magnitude(5) < 1e-12, target.name);
      const band: number[] = [1, 2, 3].map(magnitude);
      if (bound)
        for (const shift of band)
          assert.ok(shift < 1e-12, `${target.name} moved the strip by ${shift} m`);
      else {
        assert.ok(band[0]! > band[1]! && band[1]! > band[2]!);
        assert.ok(Math.abs(band[1]! / free - 0.5) < 1e-8);
      }
    }
  });

  test("HM08's subdivided surface bound to itself reproduces every subdivided target", (): void => {
    const subdivision: IHumanFaceUnitsSubdivision = subdivideHumanFaceUnits(
      UNITS,
      Float64Array.from(UNITS.positions),
      2,
    );
    const count: number = subdivision.vertexCount;
    const indices: number[] = [];
    for (let q: number = 0; 4 * q < subdivision.quads.length; ++q) {
      const [a, b, c, d] = subdivision.quads.subarray(4 * q, 4 * q + 4);
      indices.push(a!, b!, c!, a!, c!, d!);
    }
    const mesh = {
      positions: Array.from(subdivision.positions),
      normals: Array.from(
        humanBodyTemplateNormals(subdivision.positions, indices),
      ),
      indices,
      coincident: Int32Array.from({ length: count }, (_, v: number) => v),
    };
    const binding = bindHumanFaceUnits(
      UNITS,
      subdivision,
      mesh.positions,
      mesh.normals,
      Int32Array.from({ length: count }, (_, v: number): number => v),
      new Uint8Array(count),
    );
    const targets = carryHumanFaceUnits(
      UNITS,
      subdivision,
      binding,
      NO_FOLLOWERS,
      (shifts: Float64Array): Float64Array => shifts,
      mesh.coincident,
      prepareHumanSkinTargetShape(mesh),
    );
    const carried = new Map(targets.map((t) => [t.name, t]));
    for (const source of UNITS.targets) {
      const delta: Map<number, number[]> = new Map(
        Array.from(source.indices, (u: number, r: number) => [
          u,
          [0, 1, 2].map((a: number): number => source.deltas[3 * r + a]!),
        ]),
      );
      const target = carried.get(source.name);
      const at: Map<number, number> = new Map(
        Array.from(target?.indices ?? [], (v: number, r: number): [number, number] => [v, r]),
      );
      for (let v: number = 0; v < count; ++v) {
        const d: number[] = [0, 0, 0];
        for (
          let k: number = subdivision.stencilStarts[v]!;
          k < subdivision.stencilStarts[v + 1]!;
          ++k
        ) {
          const shift: number[] | undefined = delta.get(
            subdivision.stencilSources[k]!,
          );
          if (shift !== undefined)
            for (let a: number = 0; a < 3; ++a)
              d[a]! += subdivision.stencilWeights[k]! * shift[a]!;
        }
        if (Math.hypot(d[0]!, d[1]!, d[2]!) < 1e-5) continue;
        const row: number | undefined = at.get(v);
        assert.ok(row !== undefined, `${source.name} drops vertex ${v}`);
        for (let a: number = 0; a < 3; ++a)
          assert.ok(
            Math.abs(target!.positions[3 * row + a]! - d[a]!) <= 1e-9,
            `${source.name} at ${v}`,
          );
      }
    }
  });

  test("every bound vertex takes only polygons its class admits", (): void => {
    const mesh = skin((p) => [p[0]! + 0.002, p[1]!, p[2]! * 1.03]);
    const subdivision: IHumanFaceUnitsSubdivision = subdivideHumanFaceUnits(
      UNITS,
      Float64Array.from(UNITS.positions),
      2,
    );
    const binding = bindHumanFaceUnits(
      UNITS,
      subdivision,
      mesh.positions,
      mesh.normals,
      VERTICES,
      CLASSES,
    );
    // Each subdivided vertex's region polygons, as corner lists.
    const polygons: number[][][] = Array.from(
      { length: subdivision.vertexCount },
      (): number[][] => [],
    );
    for (let q: number = 0; 4 * q < subdivision.quads.length; ++q) {
      const f: number = subdivision.parents[q]!;
      const corners: number[] = Array.from(
        UNITS.polygons.subarray(
          UNITS.polygonStarts[f]!,
          UNITS.polygonStarts[f + 1]!,
        ),
      );
      for (const u of subdivision.quads.subarray(4 * q, 4 * q + 4))
        polygons[u]!.push(corners);
    }
    const lid = (u: number): number =>
      Math.sign(UNITS.upperLid[u]! - UNITS.lowerLid[u]!);
    const admits = (c: number, corners: number[]): boolean =>
      corners.some((u: number): boolean => (UNITS.flags[u]! & 3) === 0) &&
      corners.some(
        (u: number): boolean => UNITS.jaw[u]! >= 0.5 === ((c & 2) !== 0),
      ) &&
      ((c & 4) === 0 ||
        !corners.some((u: number): boolean => lid(u) < 0) ||
        corners.some((u: number): boolean => lid(u) > 0)) &&
      ((c & 8) === 0 ||
        !corners.some((u: number): boolean => lid(u) > 0) ||
        corners.some((u: number): boolean => lid(u) < 0));
    for (let n: number = 0; n < VERTICES.length; ++n) {
      let total: number = 0;
      for (
        let k: number = binding.starts[n]!;
        k < binding.starts[n + 1]!;
        ++k
      ) {
        const u: number = binding.sources[k]!;
        total += binding.weights[k]!;
        assert.ok(
          polygons[u]!.some((corners: number[]): boolean =>
            admits(CLASSES[n]!, corners),
          ),
          `vertex ${VERTICES[n]} binds across a fissure to ${u}`,
        );
      }
      if (binding.starts[n + 1]! > binding.starts[n]!)
        assert.ok(Math.abs(total - 1) <= 1e-9, `vertex ${VERTICES[n]}`);
    }
  });

  test("a symmetric warp keeps each Left target the mirror of its Right target", (): void => {
    const warp = (p: readonly number[]): number[] => [
      1.04 * p[0]! + 0.3 * p[2]! * p[2]!,
      0.97 * p[1]! + 0.1 * p[0]! * p[0]!,
      1.08 * p[2]!,
    ];
    // Mirror pairs by position: HM08's region is symmetric about z = 0.
    const key = (x: number, y: number, z: number): string => `${x},${y},${z}`;
    const at: Map<string, number> = new Map();
    for (let v: number = 0; v < COUNT; ++v)
      at.set(
        key(
          UNITS.positions[3 * v]!,
          UNITS.positions[3 * v + 1]!,
          UNITS.positions[3 * v + 2]!,
        ),
        v,
      );
    const mirror: Int32Array = Int32Array.from(
      { length: COUNT },
      (_, v: number): number =>
        at.get(
          key(
            UNITS.positions[3 * v]!,
            UNITS.positions[3 * v + 1]!,
            -UNITS.positions[3 * v + 2]!,
          ),
        ) ?? -1,
    );
    // Make each Right target the exact mirror of its Left one.
    const symmetric: IHumanFaceUnits = {
      ...UNITS,
      targets: UNITS.targets.flatMap((t) => {
        if (t.name.endsWith("Right")) return [];
        if (!t.name.endsWith("Left")) return [t];
        const rows: [number, number, number, number][] = [];
        t.indices.forEach((v: number, r: number): void => {
          if (v >= COUNT || mirror[v]! === -1) return;
          rows.push([
            mirror[v]!,
            t.deltas[3 * r]!,
            t.deltas[3 * r + 1]!,
            -t.deltas[3 * r + 2]!,
          ]);
        });
        rows.sort((a, b) => a[0] - b[0]);
        return [
          t,
          {
            ...t,
            name: t.name.replace(/Left$/, "Right"),
            indices: Uint16Array.from(rows.map((r) => r[0])),
            deltas: Float32Array.from(rows.flatMap((r) => [r[1], r[2], r[3]])),
          },
        ];
      }),
    };
    const mesh = skin(warp);
    const spline = prepareHumanThinPlateSpline(LANDMARKS, LANDMARKS.map(warp));
    const warped: Float64Array = new Float64Array(3 * UNITS.vertexCount);
    const image: number[] = [0, 0, 0];
    for (let v: number = 0; v < UNITS.vertexCount; ++v) {
      spline.map(
        [
          UNITS.positions[3 * v]!,
          UNITS.positions[3 * v + 1]!,
          UNITS.positions[3 * v + 2]!,
        ],
        image,
      );
      warped.set(image, 3 * v);
    }
    const subdivision: IHumanFaceUnitsSubdivision = subdivideHumanFaceUnits(
      symmetric,
      warped,
      2,
    );
    const binding = bindHumanFaceUnits(
      symmetric,
      subdivision,
      mesh.positions,
      mesh.normals,
      VERTICES,
      CLASSES,
    );
    const carried = new Map(
      carryHumanFaceUnits(
        symmetric,
        subdivision,
        binding,
        NO_FOLLOWERS,
        prepareHumanFaceUnitTransfer(symmetric.positions, warped, [
          ...fanHumanFacePolygons(symmetric),
          ...fanHumanFacePolygons(symmetric, 1),
        ]),
        mesh.coincident,
        prepareHumanSkinTargetShape(mesh),
      ).map((t) => [t.name, t]),
    );
    const shift = (name: string, v: number): number[] => {
      const t = carried.get(name)!;
      const r: number = t.indices!.indexOf(v);
      return r === -1
        ? [0, 0, 0]
        : [0, 1, 2].map((a: number): number => t.positions[3 * r + a]!);
    };
    for (const name of [...carried.keys()].filter((n: string): boolean =>
      n.endsWith("Left"),
    )) {
      const right: string = name.replace(/Left$/, "Right");
      for (const v of carried.get(name)!.indices!) {
        if (mirror[v]! === -1) continue;
        const l: number[] = shift(name, v);
        const r: number[] = shift(right, mirror[v]!);
        assert.ok(
          Math.hypot(l[0]! - r[0]!, l[1]! - r[1]!, l[2]! + r[2]!) <= 1e-6,
          `${name} at ${v}`,
        );
      }
    }
  });

  test("work-count guard: skips unbound subdivided vertices during stencil transpose with bit-identical output", (): void => {
    function runCarry(extraUnbound: number): {
      stencilWeightReads: number;
      positions: readonly number[] | Float32Array;
      indices: readonly number[] | Uint32Array;
    } {
      const baseSubVerts: number = 4;
      const totalSubVerts: number = baseSubVerts + extraUnbound;
      const positions: Float64Array = new Float64Array(3 * totalSubVerts);
      positions.set([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]);
      const stencilStarts: Int32Array = new Int32Array(totalSubVerts + 1);
      const stencilSources: Int32Array = new Int32Array(totalSubVerts);
      const rawWeights: Float64Array = new Float64Array(totalSubVerts).fill(1);
      for (let v: number = 0; v < totalSubVerts; ++v) {
        stencilStarts[v + 1] = v + 1;
        stencilSources[v] = v % baseSubVerts;
      }
      let stencilWeightReads: number = 0;
      const countedWeights: Float64Array = new Proxy(rawWeights, {
        get(target: Float64Array, prop: string | symbol, receiver: unknown): unknown {
          if (typeof prop === "string" && /^\d+$/u.test(prop))
            ++stencilWeightReads;
          const value: unknown = Reflect.get(target, prop, receiver);
          return typeof value === "function" ? value.bind(target) : value;
        },
      });
      const units: IHumanFaceUnits = {
        vertexCount: baseSubVerts,
        teethStart: baseSubVerts,
        positions: Float32Array.of(0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0),
        polygons: Uint16Array.of(0, 1, 2, 3),
        polygonStarts: Uint32Array.of(0, 4),
        flags: new Uint8Array(baseSubVerts),
        head: new Float32Array(baseSubVerts).fill(1),
        jaw: new Float32Array(baseSubVerts),
        upperLid: new Float32Array(baseSubVerts),
        lowerLid: new Float32Array(baseSubVerts),
        landmarks: new Map(),
        targets: [
          {
            name: "shiftX",
            pack: "faceunits01",
            indices: Uint16Array.of(0, 1, 2, 3),
            deltas: Float32Array.of(
              0.01, 0, 0,
              0.02, 0, 0,
              0.03, 0, 0,
              0.04, 0, 0,
            ),
          },
        ],
      };
      const subdivision: IHumanFaceUnitsSubdivision = {
        vertexCount: totalSubVerts,
        positions,
        quads: Int32Array.of(0, 1, 2, 3),
        parents: Int32Array.of(0),
        stencilStarts,
        stencilSources,
        stencilWeights: countedWeights,
      };
      const binding: {
        vertices: Int32Array;
        starts: Int32Array;
        sources: Int32Array;
        weights: Float64Array;
      } = {
        vertices: Int32Array.of(0, 1),
        starts: Int32Array.of(0, 2, 4),
        sources: Int32Array.of(0, 1, 2, 3),
        weights: Float64Array.of(0.5, 0.5, 0.25, 0.75),
      };
      const carried: ReturnType<typeof carryHumanFaceUnits> = carryHumanFaceUnits(
        units,
        subdivision,
        binding,
        null,
        (shifts: Float64Array): Float64Array => shifts,
        Int32Array.of(0, 1),
      );
      assert.equal(carried.length, 1);
      return {
        stencilWeightReads,
        indices: carried[0]!.indices!,
        positions: carried[0]!.positions,
      };
    }

    const base: ReturnType<typeof runCarry> = runCarry(0);
    const withUnbound: ReturnType<typeof runCarry> = runCarry(64);
    assert.equal(base.stencilWeightReads, 4);
    assert.equal(withUnbound.stencilWeightReads, base.stencilWeightReads);
    assert.deepEqual(withUnbound.indices, base.indices);
    // Analytic expectations: v0 = 0.5 * 0.01 + 0.5 * 0.02 = 0.015, v1 = 0.25 * 0.03 + 0.75 * 0.04 = 0.0375.
    assert.ok(Math.abs(withUnbound.positions[0]! - 0.015) <= 1e-9);
    assert.ok(Math.abs(withUnbound.positions[3]! - 0.0375) <= 1e-9);
    assert.deepEqual(withUnbound.positions, base.positions);
  });
});
