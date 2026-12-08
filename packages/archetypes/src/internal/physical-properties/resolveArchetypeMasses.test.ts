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
