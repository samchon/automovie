import type {
  IAutoMovieMesh,
  IAutoMovieModelShape,
  IAutoMovieVector2,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import { convexForm } from "../model-form/convexForm";
import { modelForms } from "../model-form/modelForms";
import { roundSegments } from "../model-form/roundSegments";
import { weldMeshCorners } from "../mesh-topology/weldMeshCorners";
import { assembleTestModel } from "../test/model/assembleTestModel";
import type { IModelInput } from "./IModelInput";
import type { IModelRecord } from "./IModelRecord";
import { ModelIssues } from "./ModelIssues";
import { assembleModel } from "./assembleModel";
import { formMesh } from "./formMesh";
import { modelFormings } from "./modelFormings";

const PLAIN: IModelInput = {
  id: "formed",
  family: "formed",
  name: "formed",
  stands: false,
  dimensions: {},
  provenance: { models: {}, bands: {}, figures: {}, units: {} },
  parts: [],
  connections: [],
  joints: [],
  sites: [],
  materials: [],
  images: [],
  fragments: [],
  lines: [],
  physics: null,
};

function deformedPositions(
  mesh: IAutoMovieMesh,
  targetName: string,
): number[] {
  const target = mesh.targets?.find(({ name }) => name === targetName);
  assert.ok(target, `missing morph target ${targetName}`);
  assert.equal(target.positions.length, mesh.positions.length);
  return Array.from(
    mesh.positions,
    (value: number, i: number): number => value + target.positions[i]!,
  );
}

describe("formedForms and formMesh", (): void => {
  test("a moving boundary must stay simple even when every cap triangle remains positive", () => {
    const shape = (x: number): IAutoMovieModelShape => ({
      type: "extrusion", depth: 1,
      outer: [{ x: 0, y: 0 }, { x: 5, y: 0 }, { x: 3, y: 3 }, { x: 1, y: 0.5 },
        { x: 1, y: 6 }, { x, y: 2 }, { x: 1, y: 7 }],
    });
    // The tip crosses the opposite side and leaves again before halfway.
    // The local doubled areas can stay 2.5, 11, 5.5, 1, x - 1 throughout.
    const issues = new ModelIssues();
    const record = assembleModel({
      ...PLAIN,
      parts: [{ id: "tip", shape: shape(2) }],
      formings: [{
        id: "cross", part: "tip", by: { of: "slide" },
        rows: [{ at: 0, shape: shape(2.125) }, { at: 1 }, { at: 2, shape: shape(6) }],
      }],
    }, (shape, physical, index) =>
      issues.take(modelForms({ shape, physical }), ["parts", index, "shape"]), issues);
    assert.deepEqual(issues.errors.map(({ segments }) => segments.slice(-3)), [["rows", 2, "shape"]]);
    for (const part of record.model.parts) {
      assert.equal(part.geometry.type, "mesh");
      assert.deepEqual(part.geometry.mesh.targets?.map(({ name }) => name), ["cross#0"]);
    }
  });

  test("a positive target may still collapse in stored offsets or at a weld", () => {
    const square = (s: number, depth = 1): IAutoMovieModelShape => ({
      type: "extrusion", depth,
      outer: [{ x: 0, y: 0 }, { x: s, y: 0 }, { x: s, y: s }, { x: 0, y: s }],
    });
    for (const target of [square(2 ** -60), square(1, 2 ** -60), square(2 ** -42)]) {
      const issues = new ModelIssues();
      assembleModel({
        ...PLAIN, parts: [{ id: "face", shape: square(1) }],
        formings: [{
          id: "shrink", part: "face", by: { of: "scale" },
          rows: [{ at: 0 }, { at: 1, shape: target }],
        }],
      }, (shape, physical, index) =>
        issues.take(modelForms({ shape, physical }), ["parts", index, "shape"]), issues);
      assert.deepEqual(issues.errors.map(({ segments }) => segments.slice(-3)), [["rows", 1, "shape"]]);
    }
  });

  test("forming tables read a bounded number of coordinates per target", () => {
    for (const count of [16, 32]) {
      let reads = 0;
      const rows = Array.from({ length: count }, (_, i) => ({
        get at() { ++reads; return i; },
        ...(i && { shape: { type: "sphere" as const, radius: i } }),
      }));
      const { couplings } = modelFormings([{ id: "grow", by: { of: "size" }, part: "ball", rows }]);
      assert.equal(couplings.length, count - 1);
      for (const [index, coupling] of couplings.entries()) {
        assert.equal(coupling.type, "table");
        assert.equal(coupling.rows[0]!.leader, 0);
        assert.equal(coupling.rows.at(-1)!.leader, count - 1);
        assert.deepEqual(coupling.rows.filter(({ follower }) => follower !== 0),
          [{ leader: index + 1, follower: 1 }]);
      }
      assert.ok(reads <= 5 * (count - 1), `${reads} row reads for ${count - 1} targets`);
    }
  });

  test("hollow tube with omitted segments morphs cleanly across large radius changes", (): void => {
    const roll = (outer: number): IAutoMovieModelShape => ({
      type: "tube",
      stations: [
        { y: 0, outer, inner: 0.01 },
        { y: 0.05, outer, inner: 0.01 },
      ],
    });
    const record: IModelRecord = assembleTestModel({
      ...PLAIN,
      parts: [{ id: "roll", shape: roll(0.08) }],
      formings: [
        {
          id: "winding",
          part: "roll",
          by: { of: "unwound" },
          rows: [
            { at: 0 },
            { at: 0.5, shape: roll(0.04) },
            { at: 1, shape: roll(0.015) },
          ],
        },
      ],
    });
    assert.ok(record.model.parts.length >= 3);
    let maxRestR: number = 0;
    let maxTargetR: number = 0;
    let minTargetR: number = Infinity;
    for (const part of record.model.parts) {
      assert.equal(part.geometry.type, "mesh");
      const { mesh } = part.geometry;
      assert.deepEqual(
        mesh.targets?.map(({ name }) => name),
        ["winding#1", "winding#2"],
      );
      const moved: number[] = deformedPositions(mesh, "winding#2");
      for (let i: number = 0; i < mesh.positions.length; i += 3) {
        maxRestR = Math.max(
          maxRestR,
          hypotBinary64(mesh.positions[i]!, mesh.positions[i + 2]!),
        );
        const r: number = hypotBinary64(moved[i]!, moved[i + 2]!);
        maxTargetR = Math.max(maxTargetR, r);
        minTargetR = Math.min(minTargetR, r);
      }
    }
    assert.ok(Math.abs(maxRestR - 0.08) < 1e-12);
    assert.ok(Math.abs(maxTargetR - 0.015) < 1e-12);
    assert.ok(Math.abs(minTargetR - 0.01) < 1e-12);
  });

  test("solid tube including a collapsed apex end morphs with outward winding", (): void => {
    const mantle = (radius: number, height: number): IAutoMovieModelShape => ({
      type: "tube",
      stations: [
        { y: 0, outer: 0 },
        { y: height, outer: radius },
      ],
    });
    const record: IModelRecord = assembleTestModel({
      ...PLAIN,
      parts: [{ id: "mantle", shape: mantle(0.06, 0.2) }],
      formings: [
        {
          id: "jets",
          part: "mantle",
          by: { of: "contraction" },
          rows: [{ at: 0 }, { at: 1, shape: mantle(0.025, 0.24) }],
        },
      ],
    });
    assert.equal(record.model.parts.length, 1);
    const { geometry } = record.model.parts[0]!;
    assert.equal(geometry.type, "mesh");
    const { mesh } = geometry;
    // Outward signed volume of the joined apex cone mesh must be positive.
    let signedVolume6: number = 0;
    const indices = mesh.indices!;
    for (let i: number = 0; i < indices.length; i += 3) {
      const i0: number = indices[i]! * 3;
      const i1: number = indices[i + 1]! * 3;
      const i2: number = indices[i + 2]! * 3;
      const ax: number = mesh.positions[i0]!;
      const ay: number = mesh.positions[i0 + 1]!;
      const az: number = mesh.positions[i0 + 2]!;
      const bx: number = mesh.positions[i1]!;
      const by: number = mesh.positions[i1 + 1]!;
      const bz: number = mesh.positions[i1 + 2]!;
      const cx: number = mesh.positions[i2]!;
      const cy: number = mesh.positions[i2 + 1]!;
      const cz: number = mesh.positions[i2 + 2]!;
      signedVolume6 +=
        ax * (by * cz - bz * cy) +
        ay * (bz * cx - bx * cz) +
        az * (bx * cy - by * cx);
    }
    assert.ok(signedVolume6 > 0, `expected outward winding, got ${signedVolume6}`);
    const moved: number[] = deformedPositions(mesh, "jets#1");
    let maxR: number = 0;
    let maxY: number = -Infinity;
    for (let i: number = 0; i < moved.length; i += 3) {
      maxR = Math.max(maxR, hypotBinary64(moved[i]!, moved[i + 2]!));
      maxY = Math.max(maxY, moved[i + 1]!);
    }
    assert.ok(Math.abs(maxR - 0.025) < 1e-12);
    assert.ok(Math.abs(maxY - 0.24) < 1e-12);
  });

  test("hollow dome with omitted longitudes and latitudes morphs cleanly", (): void => {
    const bell = (radius: number, height: number): IAutoMovieModelShape => ({
      type: "dome",
      radii: { x: radius, y: height, z: radius },
      wall: 0.01,
      latitude: { from: 0, to: 90 },
    });
    const record: IModelRecord = assembleTestModel({
      ...PLAIN,
      parts: [{ id: "bell", shape: bell(0.12, 0.08) }],
      formings: [
        {
          id: "closes",
          part: "bell",
          by: { of: "contraction" },
          rows: [{ at: 0 }, { at: 1, shape: bell(0.07, 0.11) }],
        },
      ],
    });
    assert.ok(record.model.parts.length > 0);
    let maxTargetY: number = -Infinity;
    for (const part of record.model.parts) {
      assert.equal(part.geometry.type, "mesh");
      const moved: number[] = deformedPositions(part.geometry.mesh, "closes#1");
      for (let i: number = 1; i < moved.length; i += 3)
        maxTargetY = Math.max(maxTargetY, moved[i]!);
    }
    assert.ok(Math.abs(maxTargetY - 0.11) < 1e-12);
  });

  test("strictly convex extrusion keeps a single prism cell and morphs via prismCell sections", (): void => {
    const trap = (topHalf: number, depth: number): IAutoMovieModelShape => ({
      type: "extrusion",
      outer: [
        { x: -0.2, y: 0 },
        { x: 0.2, y: 0 },
        { x: topHalf, y: 0.3 },
        { x: -topHalf, y: 0.3 },
      ],
      depth,
    });
    const record: IModelRecord = assembleTestModel({
      ...PLAIN,
      parts: [{ id: "wedge", shape: trap(0.15, 0.1) }],
      formings: [
        {
          id: "widen",
          part: "wedge",
          by: { of: "open" },
          rows: [{ at: 0 }, { at: 1, shape: trap(0.25, 0.2) }],
        },
      ],
    });
    assert.equal(record.model.parts.length, 1);
    const { geometry } = record.model.parts[0]!;
    assert.equal(geometry.type, "mesh");
    const moved: number[] = deformedPositions(geometry.mesh, "widen#1");
    let maxX: number = -Infinity;
    let maxZ: number = -Infinity;
    for (let i: number = 0; i < moved.length; i += 3) {
      maxX = Math.max(maxX, moved[i]!);
      maxZ = Math.max(maxZ, moved[i + 2]!);
    }
    assert.ok(Math.abs(maxX - 0.25) < 1e-12);
    assert.ok(Math.abs(maxZ - 0.1) < 1e-12);
  });

  test("non-convex tape-strip extrusion morphs cleanly even as a corner flips convexity", (): void => {
    const tape: number = 0.001;
    const roller: number = 0.01;
    const wrap: number = roller + tape;
    const rollerZ: number = 0.04 + wrap;
    const rollerY: number = 0.02;
    const hubY: number = 0.06;
    const leadTop: number = 0.045;
    const front: number = rollerZ + wrap;
    const strip = (from: number): IAutoMovieModelShape => ({
      type: "extrusion",
      outer: [
        { x: from, y: hubY },
        {
          center: { x: rollerZ, y: rollerY },
          radii: { x: wrap, y: wrap },
          from: 180,
          to: 360,
          segments: 12,
        },
        { x: front, y: leadTop },
        { x: front - tape, y: leadTop },
        {
          center: { x: rollerZ, y: rollerY },
          radii: { x: roller, y: roller },
          from: 360,
          to: 180,
          segments: 12,
        },
        { x: from + tape, y: hubY },
      ],
      depth: 0.05,
    });
    const record: IModelRecord = assembleTestModel({
      ...PLAIN,
      parts: [{ id: "tape", shape: strip(0.04) }],
      formings: [
        {
          id: "leaving",
          part: "tape",
          by: { of: "unwound" },
          rows: [
            { at: 0 },
            { at: 0.5, shape: strip(0.03) },
            { at: 1, shape: strip(0.02) },
          ],
        },
      ],
    });
    assert.ok(record.model.parts.length > 0);
    let minTargetX: number = Infinity;
    for (const part of record.model.parts) {
      assert.equal(part.geometry.type, "mesh");
      assert.deepEqual(
        part.geometry.mesh.targets?.map(({ name }) => name),
        ["leaving#1", "leaving#2"],
      );
      const moved: number[] = deformedPositions(part.geometry.mesh, "leaving#2");
      for (let i: number = 0; i < moved.length; i += 3)
        minTargetX = Math.min(minTargetX, moved[i]!);
    }
    assert.ok(Math.abs(minTargetX - 0.02) < 1e-12);
  });

  test("flat collinear extrusion morphs into a curved sagging extrusion", (): void => {
    const across: readonly number[] = [-1, -0.5, 0, 0.5, 1];
    const thickness: number = 0.01;
    const sag: number = 0.08;
    const slung = (load: number): IAutoMovieModelShape => {
      const under: IAutoMovieVector2[] = across.map((u) => ({
        x: 0.3 * u,
        y: -load * sag * (1 - u * u),
      }));
      return {
        type: "extrusion",
        outer: [
          ...under,
          ...under.map(({ x, y }) => ({ x, y: y + thickness })).reverse(),
        ],
        depth: 1.8,
      };
    };
    const record: IModelRecord = assembleTestModel({
      ...PLAIN,
      parts: [{ id: "canvas", shape: slung(0) }],
      formings: [
        {
          id: "slinging",
          part: "canvas",
          by: { of: "load" },
          rows: [{ at: 0 }, { at: 1, shape: slung(1) }],
        },
      ],
    });
    assert.ok(record.model.parts.length > 1);
    let minTargetY: number = Infinity;
    for (const part of record.model.parts) {
      assert.equal(part.geometry.type, "mesh");
      const moved: number[] = deformedPositions(part.geometry.mesh, "slinging#1");
      for (let i: number = 1; i < moved.length; i += 3)
        minTargetY = Math.min(minTargetY, moved[i]!);
    }
    assert.ok(Math.abs(minTargetY + sag) < 1e-12);
  });

  test("formMesh still rejects a general convex hull cell without sections", (): void => {
    const hull = convexForm([
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 },
      { x: 0, y: 0, z: 1 },
    ]);
    assert.throws(
      () => formMesh(hull, hull),
      /A part changes between shapes with points of their own/,
    );
  });

  test("rejects inverted CW, bow-tie self-intersecting, and midpoint-collapsing extrusion targets while keeping valid siblings", (): void => {
    const compileWithIssues = (
      input: IModelInput,
    ): { readonly record: IModelRecord; readonly issues: ModelIssues } => {
      const issues: ModelIssues = new ModelIssues();
      const record: IModelRecord = assembleModel(
        input,
        (shape, physical, index) =>
          issues.take(modelForms({ shape, physical }), ["parts", index, "shape"]),
        issues,
      );
      return { record, issues };
    };
    const unitCCW: readonly IAutoMovieVector2[] = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 1 },
      { x: 0, y: 1 },
    ];
    const unitCW: readonly IAutoMovieVector2[] = [
      { x: 0, y: 0 },
      { x: 0, y: 1 },
      { x: 1, y: 1 },
      { x: 1, y: 0 },
    ];
    const bowTie: readonly IAutoMovieVector2[] = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 0, y: 1 },
      { x: 1, y: 1 },
    ];
    const cyclicShift2: readonly IAutoMovieVector2[] = [
      { x: 1, y: 1 },
      { x: 0, y: 1 },
      { x: 0, y: 0 },
      { x: 1, y: 0 },
    ];
    const validSibling: readonly IAutoMovieVector2[] = [
      { x: 0, y: 0 },
      { x: 2, y: 0 },
      { x: 2, y: 1 },
      { x: 0, y: 1 },
    ];

    // 1. CCW -> CW emits exactly one unsupported finding and attaches no target.
    const cwRes = compileWithIssues({
      ...PLAIN,
      physics: { mass: 1, material: "steel" },
      parts: [{ id: "sq", shape: { type: "extrusion", outer: unitCCW, depth: 1 } }],
      formings: [
        {
          id: "flip",
          part: "sq",
          by: { of: "u" },
          rows: [
            { at: 0 },
            { at: 1, shape: { type: "extrusion", outer: unitCW, depth: 1 } },
          ],
        },
      ],
    });
    assert.equal(cwRes.issues.errors.length, 1);
    assert.equal(cwRes.issues.errors[0]!.kind, "unsupported");
    assert.equal(cwRes.record.model.properties?.mass, 1);
    for (const part of cwRes.record.model.parts) {
      assert.equal(part.geometry.type, "mesh");
      assert.equal(part.geometry.mesh.targets?.length ?? 0, 0);
    }

    // 2. Bow-tie self-intersection is reported while valid sibling still receives targets.
    const bowRes = compileWithIssues({
      ...PLAIN,
      physics: { mass: 1, material: "steel" },
      parts: [{ id: "sq", shape: { type: "extrusion", outer: unitCCW, depth: 1 } }],
      formings: [
        {
          id: "morph",
          part: "sq",
          by: { of: "u" },
          rows: [
            { at: 0 },
            { at: 0.5, shape: { type: "extrusion", outer: bowTie, depth: 1 } },
            { at: 1, shape: { type: "extrusion", outer: validSibling, depth: 1 } },
          ],
        },
      ],
    });
    assert.ok(bowRes.issues.errors.length >= 1);
    assert.equal(bowRes.record.model.properties?.mass, 1);
    for (const part of bowRes.record.model.parts) {
      assert.equal(part.geometry.type, "mesh");
      assert.deepEqual(
        part.geometry.mesh.targets?.map(({ name }) => name),
        ["morph#2"],
      );
    }

    // 3. Cyclic 2-corner shift collapses to a point at t = 0.5 and is rejected cleanly.
    const shiftRes = compileWithIssues({
      ...PLAIN,
      parts: [{ id: "sq", shape: { type: "extrusion", outer: unitCCW, depth: 1 } }],
      formings: [
        {
          id: "spin",
          part: "sq",
          by: { of: "u" },
          rows: [
            { at: 0 },
            { at: 1, shape: { type: "extrusion", outer: cyclicShift2, depth: 1 } },
          ],
        },
      ],
    });
    assert.equal(shiftRes.issues.errors.length, 1);
    assert.equal(shiftRes.issues.errors[0]!.kind, "unsupported");
    for (const part of shiftRes.record.model.parts) {
      assert.equal(part.geometry.type, "mesh");
      assert.equal(part.geometry.mesh.targets?.length ?? 0, 0);
    }
  });

  test("matches rounded tube station divisions automatically while preserving explicit overrides", (): void => {
    const roundedCylinder = (
      roundRadius: number,
      roundSegmentsOverride?: number,
    ): IAutoMovieModelShape => ({
      type: "tube",
      segments: 12,
      stations: [
        {
          y: 0,
          outer: 1,
          round: {
            radius: roundRadius,
            ...(roundSegmentsOverride === undefined
              ? {}
              : { segments: roundSegmentsOverride }),
          },
        },
        { y: 2, outer: 1 },
      ],
    });
    // Unstated round.segments inherits own's count (5) so 0.01 -> 0.2 morphs cleanly.
    const matched: IModelRecord = assembleTestModel({
      ...PLAIN,
      parts: [{ id: "cyl", shape: roundedCylinder(0.01) }],
      formings: [
        {
          id: "fillet",
          part: "cyl",
          by: { of: "r" },
          rows: [{ at: 0 }, { at: 1, shape: roundedCylinder(0.2) }],
        },
      ],
    });
    assert.ok(matched.model.parts.length >= 2);
    for (const part of matched.model.parts) {
      assert.equal(part.geometry.type, "mesh");
      assert.deepEqual(
        part.geometry.mesh.targets?.map(({ name }) => name),
        ["fillet#1"],
      );
    }

    // Explicit round.segments override (8 vs 5) is preserved and emits a row-specific finding.
    const issues: ModelIssues = new ModelIssues();
    assembleModel(
      {
        ...PLAIN,
        parts: [{ id: "cyl", shape: roundedCylinder(0.01) }],
        formings: [
          {
            id: "fillet",
            part: "cyl",
            by: { of: "r" },
            rows: [{ at: 0 }, { at: 1, shape: roundedCylinder(0.2, 8) }],
          },
        ],
      },
      (shape, physical, index) =>
        issues.take(modelForms({ shape, physical }), ["parts", index, "shape"]),
      issues,
    );
    assert.equal(issues.errors.length, 1);
    assert.equal(issues.errors[0]!.kind, "unsupported");
  });

  test("permanently collapsed apex emits nonzero faces, chi = 2, and exact cone volume, while opening apex keeps correspondence", (): void => {
    const sides: number = 12;
    const cone = (bottomOuter: number, topOuter: number, height: number): IAutoMovieModelShape => ({
      type: "tube",
      segments: sides,
      stations: [
        { y: 0, outer: bottomOuter },
        { y: height, outer: topOuter },
      ],
    });

    // Permanently collapsed apex: zero degenerate triangles, welded chi = 2, exact volume.
    const collapsed: IModelRecord = assembleTestModel({
      ...PLAIN,
      parts: [{ id: "tip", shape: cone(0, 0.3, 0.9) }],
      formings: [
        {
          id: "grow",
          part: "tip",
          by: { of: "s" },
          rows: [{ at: 0 }, { at: 1, shape: cone(0, 0.5, 1.2) }],
        },
      ],
    });
    assert.equal(collapsed.model.parts.length, 1);
    const { geometry } = collapsed.model.parts[0]!;
    assert.equal(geometry.type, "mesh");
    const mesh: IAutoMovieMesh = geometry.mesh;
    const indices = mesh.indices!;
    // Exactly 2*sides triangles (sides lateral + sides base cap), zero degenerate triangles.
    assert.equal(indices.length / 3, 2 * sides);
    const checkConeMesh = (
      positions: ArrayLike<number>,
      expectedRadius: number,
      expectedHeight: number,
    ): void => {
      let vol6: number = 0;
      for (let i: number = 0; i < indices.length; i += 3) {
        const i0: number = indices[i]! * 3;
        const i1: number = indices[i + 1]! * 3;
        const i2: number = indices[i + 2]! * 3;
        const ax: number = positions[i0]!;
        const ay: number = positions[i0 + 1]!;
        const az: number = positions[i0 + 2]!;
        const bx: number = positions[i1]!;
        const by: number = positions[i1 + 1]!;
        const bz: number = positions[i1 + 2]!;
        const cx: number = positions[i2]!;
        const cy: number = positions[i2 + 1]!;
        const cz: number = positions[i2 + 2]!;
        const nx: number = (by - ay) * (cz - az) - (bz - az) * (cy - ay);
        const ny: number = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
        const nz: number = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
        const area2: number = Math.sqrt(nx * nx + ny * ny + nz * nz);
        assert.ok(area2 > 1e-12, `degenerate face area2=${area2}`);
        vol6 +=
          ax * (by * cz - bz * cy) +
          ay * (bz * cx - bx * cz) +
          az * (bx * cy - by * cx);
      }
      const capArea: number =
        0.5 * sides * expectedRadius * expectedRadius * sinBinary64((2 * Math.PI) / sides);
      const expectedVol: number = (capArea * expectedHeight) / 3;
      assert.ok(Math.abs(vol6 / 6 - expectedVol) < 1e-12);
    };
    checkConeMesh(mesh.positions, 0.3, 0.9);
    const morphedPositions: number[] = deformedPositions(mesh, "grow#1");
    checkConeMesh(morphedPositions, 0.5, 1.2);
    const welded = weldMeshCorners(mesh, "cone");
    const uniqueVerts: number = new Set(welded.corners).size;
    const undirectedEdges: Set<string> = new Set();
    for (let i: number = 0; i < welded.corners.length; i += 3) {
      const a: number = welded.corners[i]!;
      const b: number = welded.corners[i + 1]!;
      const c: number = welded.corners[i + 2]!;
      for (const [u, v] of [[a, b], [b, c], [c, a]] as const)
        undirectedEdges.add(u < v ? `${u}:${v}` : `${v}:${u}`);
    }
    assert.equal(uniqueVerts - undirectedEdges.size + indices.length / 3, 2);

    // Opening apex (0 -> 0.1) retains all 4*sides triangles for full correspondence.
    const opening: IModelRecord = assembleTestModel({
      ...PLAIN,
      parts: [{ id: "open", shape: cone(0, 0.3, 0.9) }],
      formings: [
        {
          id: "widen",
          part: "open",
          by: { of: "s" },
          rows: [{ at: 0 }, { at: 1, shape: cone(0.1, 0.3, 0.9) }],
        },
      ],
    });
    const openGeo = opening.model.parts[0]!.geometry;
    assert.equal(openGeo.type, "mesh");
    assert.equal(openGeo.mesh.indices!.length / 3, 4 * sides);
    const opened: number[] = deformedPositions(openGeo.mesh, "widen#1");
    let minBottomR: number = Infinity;
    for (let i: number = 0; i < opened.length; i += 3) {
      if (Math.abs(opened[i + 1]!) < 1e-12) {
        const r: number = hypotBinary64(opened[i]!, opened[i + 2]!);
        if (r > 1e-6) minBottomR = Math.min(minBottomR, r);
      }
    }
    assert.ok(Math.abs(minBottomR - 0.1) < 1e-12);
  });

  test("terminal formed hollow tube collapses cleanly to inner === outer === core without admitting invalid ordinary solids (#7995)", (): void => {
    const core: number = 0.038;
    const roll: number = 0.06;
    const width: number = 0.05;
    const annulus = (outer: number, inner: number = core, segments?: number): IAutoMovieModelShape => ({
      type: "tube",
      ...(segments !== undefined ? { segments } : {}),
      stations: [
        { y: 0, outer, inner },
        { y: width, outer, inner },
      ],
    });

    // A standalone zero-volume solid is a range error on its stations.
    const standalone = modelForms({ shape: annulus(core, core, 24), physical: true });
    assert.equal(standalone.value?.length ?? 0, 0);
    assert.ok(
      !standalone.success && standalone.errors.some((error) =>
        error.kind === "range" && error.segments[0] === "stations" && error.reason.includes("no volume")),
      JSON.stringify(standalone),
    );

    // 2. Formed hollow tube with exact-empty terminal row (inner === outer === core) succeeds cleanly
    //    both with explicit segments and omitted segments, keeping inner radius fixed at core until
    //    exact disappearance at full discharge.
    for (const segments of [24, undefined] as const) {
      const issues: ModelIssues = new ModelIssues();
      const record: IModelRecord = assembleModel(
        {
          ...PLAIN,
          parts: [{ id: "roll", shape: annulus(roll, core, segments), color: "#d9c29c", roughness: 0.4 }],
          formings: [
            {
              id: "winding",
              part: "roll",
              by: { of: "thinned" },
              rows: [
                { at: 0 },
                { at: 1 - core / roll, shape: annulus(core, core, segments) },
              ],
            },
          ],
        },
        (shape, physical, index) =>
          issues.take(modelForms({ shape, physical }), ["parts", index, "shape"]),
        issues,
      );
      assert.equal(issues.errors.length, 0, JSON.stringify(issues.errors));
      assert.equal(issues.warnings.length, 0, JSON.stringify(issues.warnings));
      assert.equal(record.model.parts.length, segments ?? roundSegments(roll, 360, { from: 0 }));

      const measureAtWeight = (w: number): {
        readonly minR: number;
        readonly maxR: number;
        readonly signedVol: number;
      } => {
        let minR: number = Infinity;
        let maxR: number = 0;
        let vol6: number = 0;
        for (const part of record.model.parts) {
          assert.equal(part.geometry.type, "mesh");
          const { mesh } = part.geometry;
          const target = mesh.targets?.find(({ name }) => name === "winding#1");
          assert.ok(target, "missing winding#1 morph target");
          const pos: number[] = Array.from(
            mesh.positions,
            (v: number, i: number): number => v + w * target.positions[i]!,
          );
          if (mesh.normals !== null && target.normals !== null) {
            for (let i: number = 0; i + 2 < mesh.normals.length; i += 3) {
              const nx: number = mesh.normals[i]! + w * target.normals[i]!;
              const ny: number = mesh.normals[i + 1]! + w * target.normals[i + 1]!;
              const nz: number = mesh.normals[i + 2]! + w * target.normals[i + 2]!;
              const nLen: number = Math.sqrt(nx * nx + ny * ny + nz * nz);
              assert.ok(Math.abs(nLen - 1) < 1e-12, `expected unit normal, got ${nLen}`);
            }
          }
          for (let i: number = 0; i < pos.length; i += 3) {
            const r: number = hypotBinary64(pos[i]!, pos[i + 2]!);
            if (r < minR) minR = r;
            if (r > maxR) maxR = r;
          }
          const idx = mesh.indices!;
          for (let i: number = 0; i < idx.length; i += 3) {
            const i0: number = idx[i]! * 3;
            const i1: number = idx[i + 1]! * 3;
            const i2: number = idx[i + 2]! * 3;
            vol6 +=
              pos[i0]! * (pos[i1 + 1]! * pos[i2 + 2]! - pos[i1 + 2]! * pos[i2 + 1]!) +
              pos[i0 + 1]! * (pos[i1 + 2]! * pos[i2]! - pos[i1]! * pos[i2 + 2]!) +
              pos[i0 + 2]! * (pos[i1]! * pos[i2 + 1]! - pos[i1 + 1]! * pos[i2]!);
          }
        }
        return { minR, maxR, signedVol: vol6 / 6 };
      };

      const fullState = measureAtWeight(0);
      assert.ok(Math.abs(fullState.minR - core) < 1e-12);
      assert.ok(Math.abs(fullState.maxR - roll) < 1e-12);
      assert.ok(fullState.signedVol > 0);

      // Exact area-conserving mid unwind (unwound = 0.3).
      const unwound: number = 0.3;
      const midR: number = Math.sqrt(roll * roll - unwound * (roll * roll - core * core));
      const midW: number = (roll - midR) / (roll - core);
      const midState = measureAtWeight(midW);
      assert.ok(Math.abs(midState.minR - core) < 1e-12, `inner shrank to ${midState.minR}`);
      assert.ok(Math.abs(midState.maxR - midR) < 1e-12, `outer ${midState.maxR} vs ${midR}`);
      assert.ok(
        Math.abs(midState.signedVol - (1 - unwound) * fullState.signedVol) <= 1e-12,
        `mid volume ${midState.signedVol} vs ${(1 - unwound) * fullState.signedVol}`,
      );

      // Exact full discharge (unwound = 1, w = 1): inner === outer === core and zero volume.
      const emptyState = measureAtWeight(1);
      assert.ok(Math.abs(emptyState.minR - core) < 1e-12);
      assert.ok(Math.abs(emptyState.maxR - core) < 1e-12);
      assert.ok(Math.abs(emptyState.signedVol) < 1e-15);
    }

    // 3. Adverse invalid targets MUST still be rejected: inverted wall (outer < inner),
    //    zero-radius core (0 === 0), solid rest tube collapsing to empty, and segment mismatch.
    const adverseCases: readonly {
      readonly label: string;
      readonly rest: IAutoMovieModelShape;
      readonly target: IAutoMovieModelShape;
    }[] = [
      { label: "inverted-wall", rest: annulus(roll, core, 24), target: annulus(core * 0.8, core, 24) },
      { label: "zero-core", rest: annulus(roll, core, 24), target: annulus(0, 0, 24) },
      {
        label: "solid-to-empty",
        rest: { type: "tube", segments: 24, stations: [{ y: 0, outer: roll }, { y: width, outer: roll }] },
        target: annulus(core, core, 24),
      },
      { label: "segment-mismatch", rest: annulus(roll, core, 24), target: annulus(core, core, 12) },
    ];
    for (const { label, rest, target } of adverseCases) {
      const issues: ModelIssues = new ModelIssues();
      const rec: IModelRecord = assembleModel(
        {
          ...PLAIN,
          parts: [{ id: "bad", shape: rest, color: "#d9c29c", roughness: 0.4 }],
          formings: [
            {
              id: "winding",
              part: "bad",
              by: { of: "thinned" },
              rows: [{ at: 0 }, { at: 1, shape: target }],
            },
          ],
        },
        (shape, physical, index) =>
          issues.take(modelForms({ shape, physical }), ["parts", index, "shape"]),
        issues,
      );
      assert.ok(
        issues.errors.length > 0 || issues.warnings.length > 0,
        `${label} must be diagnosed`,
      );
      for (const part of rec.model.parts) {
        assert.equal(part.geometry.type, "mesh");
        assert.equal(
          part.geometry.mesh.targets?.length ?? 0,
          0,
          `${label} must not attach morph target`,
        );
      }
    }
  });
});
