import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieModelPart, IAutoMoviePrimitiveShape } from "@automovie/interface";

import type { AutoMovieArchetypeConvexCell } from "../../core/AutoMovieArchetypeConvexCell";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { ofConvexCellArchetype } from "../path-clearance/ofConvexCellArchetype";
import { archetypeBoxCorners } from "../test/archetypes/archetypeBoxCorners";
import { ofMassArchetype } from "./ofMassArchetype";
import { partsMassArchetype } from "./partsMassArchetype";
import { resolveArchetypeMasses } from "./resolveArchetypeMasses";

function boxPart(id: string, width: number, height: number, depth: number, x: number): IAutoMovieModelPart {
  const shape: IAutoMoviePrimitiveShape = { type: "box", width, height, depth };
  return {
    id,
    name: null,
    geometry: { type: "primitive", shape },
    material: null,
    attachedBone: null,
    transform: AutoMovieArchetypeFrame.upright({ x, y: 0, z: 0 }),
  };
}

describe("resolveArchetypeMasses", (): void => {
  test("a rounded zero part mass can still contribute a finite parallel-axis moment", (): void => {
    // The far cube's 2^-1200 kg allocation times its squared distance contributes 1 kg m².
    const parts: IAutoMovieModelPart[] = [boxPart("near", 1, 1, 1, 0), boxPart("far", 1, 1, 1, 2 ** 600)];
    const shares: Record<string, number> = { near: 2 ** 600, far: 2 ** -600 };
    const result: ReturnType<typeof resolveArchetypeMasses> = resolveArchetypeMasses(parts, 1, {}, shares);
    // The normalized near share is exactly one. The far share underflows to positive zero.
    assert.deepEqual(Object.keys(result.masses), ["near", "far"]);
    assert.ok(nclose(result.masses.near!, 1, 0));
    assert.ok(Object.is(result.masses.far, 0));
    assert.equal(result.properties.centerOfMass.x, 2 ** -600);
    assert.equal(result.properties.inertia.xx, 1 / 6);
    assert.equal(result.properties.inertia.yy, 1 + 1 / 6);
  });

  test("keeps zero-weight centres in the coordinate scale of the ordered mean", (): void => {
    const parts: IAutoMovieModelPart[] = [boxPart("load", 1, 1, 1, 3), boxPart("empty", 1, 1, 1, 47)];
    const shares: Record<string, number> = { empty: 0 };
    const combined: ReturnType<typeof resolveArchetypeMasses> = resolveArchetypeMasses(parts, 4, {}, shares);
    // The zero-weight centre sets the scale. Rounding gives the predecessor of 3.
    assert.equal(combined.properties.centerOfMass.x, 2.9999999999999996);
    assert.equal(ofMassArchetype(parts, 4, {}, shares).centerOfMass.x, 2.9999999999999996);
    // An explicit zero share leaves the entire exact four kilograms on the load.
    assert.deepEqual(Object.keys(combined.masses), ["load", "empty"]);
    assert.ok(nclose(combined.masses.load!, 4, 0));
    assert.ok(Object.is(combined.masses.empty, 0));
  });

  test("a part-only read requires neither placements nor a representable world tensor", (): void => {
    const near: IAutoMovieModelPart = boxPart("near", 1, 1, 1, 0);
    const far: IAutoMovieModelPart = boxPart("far", 1, 1, 1, 2 ** 600);
    const local: IAutoMovieModelPart = {
      ...far,
      get transform(): IAutoMovieModelPart["transform"] {
        throw new Error("placement read");
      },
    };
    // Equal unit volumes split the power-of-two mass exactly.
    const masses: Record<string, number> = partsMassArchetype([near, local], 4);
    assert.deepEqual(Object.keys(masses), ["near", "far"]);
    assert.ok(nclose(masses.near!, 2, 0));
    assert.ok(nclose(masses.far!, 2, 0));
    for (const read of [resolveArchetypeMasses, ofMassArchetype]) {
      assert.throws(() => read([near, local], 4), /placement read/);
      assert.throws(() => read([near, far], 4), /tensor is not representable/);
    }
  });

  test("invalid total and local weights fail before later geometry is read", (): void => {
    const first: IAutoMovieModelPart = boxPart("first", 1, 1, 1, 0);
    const later: IAutoMovieModelPart = {
      ...first,
      id: "later",
      get geometry(): IAutoMovieModelPart["geometry"] {
        throw new Error("later geometry read");
      },
    };
    for (const read of [resolveArchetypeMasses, ofMassArchetype, partsMassArchetype]) {
      assert.throws(() => read([later], 0), /positive total mass/);
      assert.throws(() => read([first, later], 1, { first: -1 }), /positive relative density/);
    }
  });

  test("matches ofMassArchetype and partsMassArchetype bit-for-bit across primitives, convex cells, densities, shares and planes", (): void => {
    const cell: AutoMovieArchetypeConvexCell.ICell = ofConvexCellArchetype(
      archetypeBoxCorners({ x: 0.4, y: 0.5, z: 0.6 }, { x: 0.1, y: 0, z: 0 }),
    );
    const cells: AutoMovieArchetypeConvexCell.Table = new Map([["wall", cell]]);
    const parts: IAutoMovieModelPart[] = [
      boxPart("base", 0.5, 0.2, 0.5, -0.5),
      {
        id: "wall",
        name: null,
        geometry: cell.geometry,
        material: null,
        attachedBone: null,
        transform: AutoMovieArchetypeFrame.upright({ x: 0.6, y: 0.25, z: 0 }),
      },
      {
        id: "label",
        name: null,
        geometry: { type: "primitive", shape: { type: "plane", width: 0.2, depth: 0.2 } },
        material: null,
        attachedBone: null,
        transform: AutoMovieArchetypeFrame.upright({ x: 0, y: 0.5, z: 0 }),
      },
    ];
    const densities: Readonly<Record<string, number>> = { base: 2.5 };
    const shares: Readonly<Record<string, number>> = { wall: 3 };
    const resolved: ReturnType<typeof resolveArchetypeMasses> = resolveArchetypeMasses(
      parts,
      15,
      densities,
      shares,
      cells,
    );
    const expectedProps: ReturnType<typeof ofMassArchetype> = ofMassArchetype(
      parts,
      15,
      densities,
      shares,
      cells,
    );
    const expectedParts: ReturnType<typeof partsMassArchetype> = partsMassArchetype(
      parts,
      15,
      densities,
      shares,
      cells,
    );
    assert.deepEqual(resolved.properties, expectedProps);
    assert.deepEqual(resolved.masses, expectedParts);
  });

  test("reads each part geometry and convex cell table entry exactly once", (): void => {
    const cell: AutoMovieArchetypeConvexCell.ICell = ofConvexCellArchetype(
      archetypeBoxCorners({ x: 0.3, y: 0.3, z: 0.3 }),
    );
    let cellGets: number = 0;
    class CountingCells extends Map<string, AutoMovieArchetypeConvexCell.ICell> {
      public override get(key: string): AutoMovieArchetypeConvexCell.ICell | undefined {
        ++cellGets;
        return super.get(key);
      }
    }
    const cells: CountingCells = new CountingCells([["hull", cell]]);
    let geometryReads: number = 0;
    const rawBox: IAutoMovieModelPart = boxPart("box", 0.2, 0.4, 0.6, 0);
    const countedBox: IAutoMovieModelPart = {
      ...rawBox,
      get geometry(): IAutoMovieModelPart["geometry"] {
        ++geometryReads;
        return rawBox.geometry;
      },
    };
    const hullPart: IAutoMovieModelPart = {
      id: "hull",
      name: null,
      geometry: cell.geometry,
      material: null,
      attachedBone: null,
      transform: AutoMovieArchetypeFrame.upright({ x: 1, y: 0, z: 0 }),
    };
    resolveArchetypeMasses([countedBox, hullPart], 6, {}, {}, cells);
    // Single pass: 2 parts -> 2 cell lookups (one per part), 1 primitive geometry read on countedBox.
    assert.equal(cellGets, 2);
    assert.equal(geometryReads, 2); // localMassArchetype reads part.geometry.type and part.geometry.shape once each
  });
});
