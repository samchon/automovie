import type { IAutoMovieGeometry, IAutoMovieModelPart } from "@automovie/interface";

import { archetypeBoxCorners } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeBoxCorners";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeConvexCell } from "../../core/AutoMovieArchetypeConvexCell";
import { ofConvexCellArchetype } from "../path-clearance/ofConvexCellArchetype";
import { localMassArchetype } from "./localMassArchetype";

function part(id: string, geometry: IAutoMovieGeometry): IAutoMovieModelPart {
  return { id, name: null, geometry, material: null, attachedBone: null, transform: null };
}

const CELL: AutoMovieArchetypeConvexCell.ICell = ofConvexCellArchetype(archetypeBoxCorners({ x: 1, y: 2, z: 3 }));

test("reads a declared convex cell for the part that still shows its geometry", (): void => {
  assert.equal(localMassArchetype(part("hull", CELL.geometry), new Map([["hull", CELL]])), CELL);
});

test("refuses a declared cell whose part no longer shows its geometry", (): void => {
  assert.throws(
    () => localMassArchetype(part("hull", { type: "primitive", shape: { type: "box", width: 1, height: 2, depth: 3 } }), new Map([["hull", CELL]])),
    /Convex cell hull no longer matches its visible geometry/,
  );
});

test("weighs an undeclared primitive as a uniform solid and leaves other geometry massless", (): void => {
  const box = localMassArchetype(part("box", { type: "primitive", shape: { type: "box", width: 1, height: 2, depth: 3 } }), new Map([["hull", CELL]]));
  assert.equal(box?.volume, 6);
  assert.equal(localMassArchetype(part("hull-copy", CELL.geometry), new Map()), null);
});
