import type {
  IAutoMovieMesh,
  IAutoMovieModelShape,
  IAutoMovieVector2,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { convexForm } from "../model-form/convexForm";
import { assembleTestModel } from "../test/model/assembleTestModel";
import type { IModelInput } from "./IModelInput";
import type { IModelRecord } from "./IModelRecord";
import { formMesh } from "./formMesh";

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
});
