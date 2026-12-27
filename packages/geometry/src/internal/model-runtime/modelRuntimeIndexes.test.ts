import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieModelShape } from "@automovie/interface";

import type { IModelForm } from "../model-form/IModelForm";
import { modelForms } from "../model-form/modelForms";
import type { IModelInput } from "./IModelInput";
import type { IModelRecord } from "./IModelRecord";
import { ModelIssues } from "./ModelIssues";
import { assembleModel } from "./assembleModel";
import { thinShells } from "./thinShells";

const BASE: IModelInput = {
  id: "indexed",
  family: "indexed",
  name: "indexed",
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

function runAssembly(input: IModelInput): { readonly record: IModelRecord; readonly issues: ModelIssues } {
  const issues: ModelIssues = new ModelIssues();
  const record: IModelRecord = assembleModel(
    input,
    (shape: IAutoMovieModelShape, physical: boolean, index: number): readonly IModelForm[] =>
      issues.take(modelForms({ shape, physical }), ["parts", index, "shape"]),
    issues,
  );
  return { record, issues };
}

describe("model-runtime ordered indexes", (): void => {
  test("preserves exact piece order, zero duplicates, and finding order across fits, outputs, and yields", (): void => {
    const ring: IAutoMovieModelShape = {
      type: "tube",
      segments: 4,
      stations: [
        { y: 0, outer: 0.2, inner: 0.1 },
        { y: 0.1, outer: 0.2, inner: 0.1 },
      ],
    };
    const input: IModelInput = {
      ...BASE,
      physics: { mass: 5, material: "steel" },
      parts: [
        { id: "ring", shape: ring },
        {
          id: "core",
          shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 },
          yields: {
            type: "sheet",
            along: "y",
            held: ["anchor"],
            carries: ["ring", "core"],
            fabric: { bending: 1 },
            source: "test",
          },
        },
        {
          id: "strut",
          shape: {
            type: "strut",
            radius: 0.01,
            from: { part: null, offset: { x: 0, y: 0, z: 0 } },
            to: { part: null, offset: { x: 0, y: 0, z: 0 } },
            vanish: true,
          },
        },
      ],
      sites: [{ id: "anchor", at: { part: "core", align: { y: "max" } } }],
      fits: [
        { parts: ["ring", "core", "missingFit"], depth: 0.01 },
        { parts: ["strut", "core"], depth: 0.01 },
      ],
      outputs: [
        {
          channel: "drive",
          factor: 1,
          to: { type: "scale", part: "ring", axis: "y" },
        },
        {
          channel: "drive",
          factor: 1,
          to: { type: "scale", part: "missingPart", axis: "y" },
        },
      ],
    };

    const { record, issues } = runAssembly(input);
    const ringIds: string[] = record.model.parts
      .filter(({ name }) => name === "ring")
      .map(({ id }) => id);
    assert.equal(ringIds.length, 4);

    // Fits keep exact piece order with zero duplicates; vanishing strut emits no missing-part error.
    assert.deepEqual(record.scene.fits, [
      { parts: [...ringIds, "core"], depth: 0.01 },
    ]);
    // Outputs expand multi-form parts in exact piece order.
    assert.deepEqual(
      record.scene.outputs?.map((o) => ("part" in o.to ? o.to.part : null)),
      ringIds,
    );
    // Yields carries expands multi-form parts in exact piece order.
    const coreYield = record.model.yields.core;
    assert.ok(coreYield && coreYield.type === "sheet");
    assert.deepEqual(coreYield.carries, ringIds);

    assert.deepEqual(
      issues.errors.map((e) => [e.producer, e.kind, e.segments]),
      [
        ["model.yields", "reference", ["parts", 1, "yields", "carries", 1]],
        ["model.output", "reference", ["outputs", 1, "to", "part"]],
        ["model.fit", "reference", ["fits", 0, "parts", 2]],
      ],
    );
  });

  test("groups multiple hollow multi-form parts identically and preserves thinShells surface cancellation", (): void => {
    const tube = (yOffset: number): IAutoMovieModelShape => ({
      type: "tube",
      segments: 6,
      stations: [
        { y: yOffset, outer: 0.25, inner: 0.2 },
        { y: yOffset + 0.3, outer: 0.25, inner: 0.2 },
      ],
    });
    const input: IModelInput = {
      ...BASE,
      physics: { mass: 10, material: "steel" },
      parts: [
        { id: "hullA", hollow: true, mass: 4, shape: tube(0) },
        { id: "solid", shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 } },
        { id: "hullB", hollow: true, mass: 6, shape: tube(0.5) },
      ],
    };

    const { record, issues } = runAssembly(input);
    assert.equal(issues.errors.length, 0);
    const sumFor = (prefix: string): number =>
      Object.entries(record.model.masses)
        .filter(([id]) => id.includes(prefix))
        .reduce((sum, [, m]) => sum + m, 0);
    assert.ok(Math.abs(sumFor("hullA") - 4) < 1e-12);
    assert.ok(Math.abs(sumFor("hullB") - 6) < 1e-12);
    assert.ok(Math.abs(record.model.masses.solid! - 0) < 1e-12);

    // Adjacent stacked unit cube prisms cancel their shared interior quad face in thinShells.
    const cubeExtrusion: IAutoMovieModelShape = {
      type: "extrusion",
      outer: [
        { x: -0.5, y: -0.5 },
        { x: 0.5, y: -0.5 },
        { x: 0.5, y: 0.5 },
        { x: -0.5, y: 0.5 },
      ],
      depth: 1,
    };
    const basePrism: readonly IModelForm[] = modelForms({
      shape: cubeExtrusion,
      physical: true,
    }).value!;
    const stackedForms: readonly IModelForm[] = [
      ...basePrism,
      ...basePrism.map((f) => ({
        ...f,
        frame: { ...f.frame, translation: { x: 0, y: 0, z: 1 } },
      })),
    ];
    const twoShells = thinShells(stackedForms, "stacked");
    assert.equal(twoShells.length, 2);
    assert.ok(Math.abs(twoShells[0]!.volume - 1) < 1e-12);
    assert.ok(Math.abs(twoShells[1]!.volume - 1) < 1e-12);
    // Outward centroid shifts away from the cancelled interior face (+0.5 / -0.5 -> ±0.1).
    assert.ok(Math.abs(twoShells[0]!.centroid.z + 0.1) < 1e-12);
    assert.ok(Math.abs(twoShells[1]!.centroid.z - 0.1) < 1e-12);
  });

  test("thinShells spatial sweep scales linearly on 64/128 disjoint prisms plus one shared face", (): void => {
    const unitCube: IAutoMovieModelShape = {
      type: "extrusion",
      outer: [
        { x: -0.5, y: -0.5 },
        { x: 0.5, y: -0.5 },
        { x: 0.5, y: 0.5 },
        { x: -0.5, y: 0.5 },
      ],
      depth: 1,
    };
    const base: IModelForm = modelForms({ shape: unitCube, physical: true }).value![0]!;
    const runDisjoint = (count: number): number => {
      let coordReads: number = 0;
      const forms: IModelForm[] = [];
      for (let i: number = 0; i < count; ++i) {
        // First two prisms share a face at x = 0.5; the remaining prisms are spaced apart along X.
        const tx: number = i === 0 ? 0 : i === 1 ? 1 : 3 * i;
        const hull = base.solid!.kind === "hull" ? base.solid!.hull! : undefined;
        assert.ok(hull);
        const watchedFaces = hull.faces.map((face) => ({
          ...face,
          loop: face.loop.map((v) => ({
            get x(): number {
              ++coordReads;
              return v.x;
            },
            get y(): number {
              ++coordReads;
              return v.y;
            },
            get z(): number {
              ++coordReads;
              return v.z;
            },
          })),
        }));
        forms.push({
          ...base,
          frame: { ...base.frame, translation: { x: tx, y: 0, z: 0 } },
          solid: {
            ...(base.solid as Extract<NonNullable<IModelForm["solid"]>, { kind: "hull" }>),
            hull: { ...hull, faces: watchedFaces },
          },
        });
      }
      const shells = thinShells(forms, "disjoint");
      assert.equal(shells.length, count);
      // Total enclosed volume = count; shared face reduces forms[0] and forms[1] area from 6 to 5.
      const totalArea: number = 2 * 5 + (count - 2) * 6;
      assert.ok(Math.abs(shells[0]!.volume - (count * 5) / totalArea) < 1e-12);
      assert.ok(Math.abs(shells[1]!.volume - (count * 5) / totalArea) < 1e-12);
      assert.ok(Math.abs(shells[2]!.volume - (count * 6) / totalArea) < 1e-12);
      return coordReads;
    };
    const reads64: number = runDisjoint(64);
    const reads128: number = runDisjoint(128);
    assert.ok(reads128 <= 2.2 * reads64, `expected linear scaling: ${reads64} -> ${reads128}`);
  });
});
