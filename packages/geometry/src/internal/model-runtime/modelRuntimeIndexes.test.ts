import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieModelDrawing,
  IAutoMovieModelShape,
  IAutoMoviePhysicalHullFaces,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IModelForm } from "../model-form/IModelForm";
import { modelForms } from "../model-form/modelForms";
import { primitiveForm } from "../model-form/primitiveForm";
import { digestTestContent } from "../test/model/digestTestContent";
import type { IModelInput } from "./IModelInput";
import type { IModelRecord } from "./IModelRecord";
import { ModelIssues } from "./ModelIssues";
import { assembleModel } from "./assembleModel";
import { formDigests } from "./formDigests";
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

function runAssembly(
  input: IModelInput,
  options: { readonly withDigests?: boolean } = {},
): {
  readonly record: IModelRecord;
  readonly issues: ModelIssues;
  readonly digestCalls: number;
} {
  const issues: ModelIssues = new ModelIssues();
  let digestCalls: number = 0;
  const countingDigest = (value: unknown): string => {
    ++digestCalls;
    return digestTestContent(value);
  };
  const record: IModelRecord = assembleModel(
    input,
    (shape: IAutoMovieModelShape, physical: boolean, index: number): readonly IModelForm[] => {
      const built: readonly IModelForm[] = issues.take(
        modelForms({ shape, physical }),
        ["parts", index, "shape"],
      );
      if (!options.withDigests) return built;
      return built.map(
        (item: IModelForm): IModelForm => ({
          ...item,
          digests: formDigests(item, digestTestContent),
        }),
      );
    },
    countingDigest,
    issues,
  );
  return { record, issues, digestCalls };
}

describe("model-runtime ordered indexes and canonical assembly keys", (): void => {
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

  test("canonical assemblyKey matches with or without precomputed form digests and invalidates on morphs", (): void => {
    const holedPost: IAutoMovieModelShape = {
      type: "extrusion",
      outer: [
        { x: -0.1, y: 0 },
        { x: 0.1, y: 0 },
        { x: 0.1, y: 1 },
        { x: -0.1, y: 1 },
      ],
      holes: [
        [
          { x: -0.02, y: 0.2 },
          { x: 0.02, y: 0.2 },
          { x: 0.02, y: 0.3 },
          { x: -0.02, y: 0.3 },
        ],
      ],
      depth: 0.05,
    };
    const input: IModelInput = {
      ...BASE,
      physics: { mass: 8, material: "steel" },
      parts: [
        { id: "left", shape: holedPost },
        { id: "right", shape: holedPost },
      ],
    };

    const inline = runAssembly(input, { withDigests: false });
    const cached = runAssembly(input, { withDigests: true });
    assert.equal(inline.issues.errors.length, 0);
    assert.equal(cached.issues.errors.length, 0);
    // Bit-for-bit identical assembly key whether digests were precomputed or inline.
    assert.equal(cached.record.key, inline.record.key);
    // Precomputed form digests collapse assembly hashing to a single final digest call.
    assert.equal(cached.digestCalls, 1);
    assert.ok(inline.digestCalls > 1);

    // Morph target changes clear stale form digests and produce a distinct key.
    const formed = (outer: number): IModelInput => ({
      ...BASE,
      parts: [
        {
          id: "roll",
          shape: {
            type: "tube",
            segments: 8,
            stations: [
              { y: 0, outer: 0.08, inner: 0.02 },
              { y: 0.05, outer: 0.08, inner: 0.02 },
            ],
          },
        },
      ],
      formings: [
        {
          id: "wind",
          part: "roll",
          by: { of: "u" },
          rows: [
            { at: 0 },
            {
              at: 1,
              shape: {
                type: "tube",
                segments: 8,
                stations: [
                  { y: 0, outer, inner: 0.02 },
                  { y: 0.05, outer, inner: 0.02 },
                ],
              },
            },
          ],
        },
      ],
    });
    const morphedA = runAssembly(formed(0.05), { withDigests: true });
    const morphedB = runAssembly(formed(0.03), { withDigests: true });
    assert.equal(morphedA.issues.errors.length, 0);
    assert.equal(morphedB.issues.errors.length, 0);
    assert.notEqual(morphedA.record.key, morphedB.record.key);
  });

  test("a drawing that several parts show is digested once, under the key of parts that each draw their own", (): void => {
    const drawn = (count: number, shared: boolean): ReturnType<typeof runAssembly> => {
      const form: IAutoMovieModelDrawing.IBevel = { type: "bevel", width: 1, height: 1, depth: 0.1, inset: 0.02 };
      const ids: readonly string[] = Array.from({ length: count }, (_, i) => `panel${i}`);
      const result = runAssembly({
        ...BASE,
        parts: ids.map((id) => ({ id, shape: { type: "box", width: 1, height: 1, depth: 0.1 } })),
        drawings: ids.map((part) => ({ part, form: shared ? form : { ...form } })),
      }, { withDigests: true });
      assert.deepEqual(result.issues.errors, []);
      return result;
    };
    const many = drawn(8, true);
    assert.equal(many.digestCalls, drawn(2, true).digestCalls);
    assert.equal(many.record.key, drawn(8, false).record.key);
  });

  test("formDigests hashes actual cell.geometry, avoids double-hashing hull.faces, never reads derived flat/edges, and ignores point aliasing", (): void => {
    // 1. Physical indexed outward tetrahedron with UVs where meshForm keeps drawing distinct from cell.geometry.
    const tetMesh: IAutoMovieModelShape = {
      type: "mesh",
      mesh: {
        positions: [
          0, 0, 0,
          1, 0, 0,
          0, 1, 0,
          0, 0, 1,
        ],
        normals: null,
        uvs: [0, 0, 1, 0, 0, 1, 0.5, 0.5],
        indices: [
          0, 2, 1,
          0, 1, 3,
          1, 2, 3,
          2, 0, 3,
        ],
        skin: null,
      },
    };
    const tetInput: IModelInput = {
      ...BASE,
      physics: { mass: 2, material: "steel" },
      parts: [{ id: "tet", shape: tetMesh }],
    };
    const inlineTet = runAssembly(tetInput, { withDigests: false });
    const cachedTet = runAssembly(tetInput, { withDigests: true });
    assert.equal(inlineTet.issues.errors.length, 0);
    assert.equal(cachedTet.issues.errors.length, 0);
    assert.equal(cachedTet.record.key, inlineTet.record.key);

    // Changing only cell.geometry changes cell digest.
    const tetForm: IModelForm = modelForms({ shape: tetMesh, physical: true }).value![0]!;
    assert.ok(tetForm.cell);
    assert.notEqual(tetForm.geometry, tetForm.cell.geometry);
    const d1 = formDigests(tetForm, digestTestContent);
    const alteredCellForm: IModelForm = {
      ...tetForm,
      cell: {
        ...tetForm.cell,
        geometry: {
          type: "mesh",
          mesh: {
            ...tetForm.cell.geometry.mesh,
            positions: Array.from(tetForm.cell.geometry.mesh.positions, (v) => v + 0.01),
          },
        },
      },
    };
    const d2 = formDigests(alteredCellForm, digestTestContent);
    assert.notEqual(d2.cell, d1.cell);

    // 2. Derived `flat` and `edges` getters on hull record zero reads during formDigests.
    let derivedReads: number = 0;
    const baseHull: IAutoMoviePhysicalHullFaces.IHull = tetForm.cell.hull;
    const guardedHull: IAutoMoviePhysicalHullFaces.IHull = {
      faces: baseHull.faces,
      vertices: baseHull.vertices,
      centre: baseHull.centre,
      radius: baseHull.radius,
      depth: baseHull.depth,
      buried: baseHull.buried,
      tolerance: baseHull.tolerance,
    };
    Object.defineProperty(guardedHull, "flat", {
      enumerable: true,
      get() {
        ++derivedReads;
        return baseHull.flat;
      },
    });
    Object.defineProperty(guardedHull, "edges", {
      enumerable: true,
      get() {
        ++derivedReads;
        return baseHull.edges;
      },
    });
    formDigests(
      {
        ...tetForm,
        cell: { ...tetForm.cell, hull: guardedHull },
        solid: tetForm.solid?.kind === "hull"
          ? { ...tetForm.solid, hull: guardedHull }
          : tetForm.solid,
      },
      digestTestContent,
    );
    assert.equal(derivedReads, 0);

    // 3. Cylinder/cone (no cell, hull solid) hashes hull.faces exactly once.
    const cylForm: IModelForm = primitiveForm({
      type: "cylinder",
      radius: 0.2,
      height: 0.5,
    });
    assert.equal(cylForm.cell, undefined);
    let hullHashes: number = 0;
    formDigests(cylForm, (value: unknown): string => {
      if (
        value !== null &&
        typeof value === "object" &&
        "faces" in value &&
        "vertices" in value
      )
        ++hullHashes;
      return digestTestContent(value);
    });
    assert.equal(hullHashes, 1);

    // 4. Aliased vs deep-copied equal points on cell and solid produce identical digests.
    const copiedPoints: IAutoMovieVector3[] = tetForm.cell.hull.vertices.map((p) => ({
      x: p.x,
      y: p.y,
      z: p.z,
    }));
    const deepCopiedForm: IModelForm = {
      ...tetForm,
      cell: { ...tetForm.cell, points: copiedPoints },
      solid: tetForm.solid?.kind === "hull"
        ? { ...tetForm.solid, points: copiedPoints }
        : tetForm.solid,
    };
    const dAliased = formDigests(tetForm, digestTestContent);
    const dCopied = formDigests(deepCopiedForm, digestTestContent);
    assert.deepEqual(dCopied, dAliased);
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
