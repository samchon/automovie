import type { IAutoMovieSoftBodyDomain, IAutoMovieSoftBodyState } from "@automovie/interface";

import { softPanel } from "../../../../tooling/test-runner/src/support/engine/softPanel";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, it } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineSoftBody } from "./AutoMovieEngineSoftBody";

/** A rest snapshot supplied directly at the geometry boundary. */
function restSnapshot(domain: IAutoMovieSoftBodyDomain): IAutoMovieSoftBodyState {
  return {
    domain: domain.id,
    state: null,
    step: 0,
    time: 0,
    positions: domain.rest.slice(),
    velocities: new Array<number>(domain.rest.length).fill(0),
    maxSpeed: 0,
    maxStrain: 0,
    contacts: 0,
  };
}

/** Whether every value matches the expected one at its index within 1e-12. */
function closeAll(values: readonly number[] | null | undefined, expected: (index: number) => number): boolean {
  return values !== null && values !== undefined && values.every((value, i): boolean => nclose(value, expected(i), 1e-12));
}

describe("AutoMovieEngineSoftBody.prepareSoftBodySurfaceGeometry", () => {
  it("emits a rug's row-major quads, particle-order positions, +Y normals and normalized UVs", () => {
    const rug = softPanel({ columns: 3, rows: 3, axisV: { x: 0, y: 0, z: 1 }, overrides: { id: "rug" } });
    const snapshot = restSnapshot(rug);
    const surface = AutoMovieEngineSoftBody.prepareSoftBodySurfaceGeometry(rug)(snapshot);
    assert.deepEqual([surface.domain, surface.step, surface.mesh.skin], ["rug", 0, null]);
    assert.deepEqual(
      surface.mesh.indices,
      [0, 3, 1, 1, 3, 4, 1, 4, 2, 2, 4, 5, 3, 6, 4, 4, 6, 7, 4, 7, 5, 5, 7, 8],
    );
    assert.equal(surface.mesh.positions.length, 27);
    assert.ok(closeAll(surface.mesh.positions, (i) => snapshot.positions[i]!));
    assert.equal(surface.mesh.normals?.length, 27);
    assert.ok(closeAll(surface.mesh.normals, (i) => (i % 3 === 1 ? 1 : 0)));
    const uvs: number[] = surface.mesh.uvs!;
    assert.equal(uvs.length, 18);
    // Corner (0, 0), centre (1/2, 1/2), far corner (1, 1).
    assert.ok(closeAll([uvs[0]!, uvs[1]!, uvs[8]!, uvs[9]!, uvs[16]!, uvs[17]!], (i) => [0, 0, 0.5, 0.5, 1, 1][i]!));
  });

  it("returns fresh arrays and current bounds for each snapshot of one preparation", () => {
    const rug = softPanel({ columns: 3, rows: 3, axisV: { x: 0, y: 0, z: 1 }, overrides: { id: "rug" } });
    const extract = AutoMovieEngineSoftBody.prepareSoftBodySurfaceGeometry(rug);
    const snapshot = restSnapshot(rug);
    const raised: IAutoMovieSoftBodyState = {
      ...snapshot,
      positions: snapshot.positions.map((value, i) => (i % 3 === 1 ? value + 1 : value)),
    };
    const surface = extract(snapshot);
    const lifted = extract(raised);
    assert.notEqual(surface.mesh.positions, snapshot.positions);
    assert.notEqual(lifted.mesh.positions, raised.positions);
    assert.notEqual(lifted.mesh.positions, surface.mesh.positions);
    assert.notEqual(lifted.mesh.normals, surface.mesh.normals);
    assert.notEqual(lifted.mesh.uvs, surface.mesh.uvs);
    assert.notEqual(lifted.mesh.indices, surface.mesh.indices);
    assert.ok(surface.bounds !== null && lifted.bounds !== null);
    assert.ok(closeAll([surface.bounds.min.y, surface.bounds.max.y, lifted.bounds.min.y, lifted.bounds.max.y], (i) => [0, 0, 1, 1][i]!));
  });

  it("faces a hanging curtain +Z across its authored XY extent", () => {
    const curtain = softPanel({ columns: 3, rows: 3 });
    const hanging = AutoMovieEngineSoftBody.prepareSoftBodySurfaceGeometry(curtain)(restSnapshot(curtain));
    assert.ok(hanging.bounds !== null);
    const { min, max } = hanging.bounds;
    assert.ok(closeAll([min.x, max.x, min.y, max.y], (i) => [0, 0.5, -0.5, 0][i]!));
    assert.equal(hanging.mesh.normals?.length, 27);
    assert.ok(closeAll(hanging.mesh.normals, (i) => (i % 3 === 2 ? 1 : 0)));
  });

  it("keeps a one-column or one-row cord's vertices and surviving-axis UVs without triangles", () => {
    for (const [columns, rows] of [
      [1, 4],
      [4, 1],
    ] as const) {
      const cord = softPanel({ columns, rows });
      const line = AutoMovieEngineSoftBody.prepareSoftBodySurfaceGeometry(cord)(restSnapshot(cord));
      assert.deepEqual([line.mesh.indices, line.bounds, line.mesh.positions.length], [[], null, 12]);
      assert.equal(line.mesh.normals?.length, 12);
      assert.ok(closeAll(line.mesh.normals, (i) => (i % 3 === 1 ? 1 : 0)), "normals fall back to +Y");
      assert.equal(line.mesh.uvs?.length, 8);
      const along: number = columns === 1 ? 1 : 0;
      assert.ok(closeAll(line.mesh.uvs, (i) => (i % 2 === along ? Math.floor(i / 2) / 3 : 0)));
    }
  });
});
