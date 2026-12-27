import {
  AutoMovieGeometryMeshInspectionOperations,
  AutoMovieGeometryMeshTopologyOperations,
} from "@automovie/geometry";
import type { IAutoMovieModelDeclaration, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";

import { prepareArchetype } from "./prepareArchetype";
import { requireArchetypeFixture } from "./requireArchetypeFixture";

/** Locate resting contacts on the visible triangles of a single rigid object. */
export function prepareDrawnSurface<Id extends string, D extends string>(
  input: IAutoMovieModelDeclaration<Id, D>,
) {
  const prepared = prepareArchetype(input, { tables: ["pose", "mesh"] });
  const { model, reader } = prepared;
  const clear = new Set(model.materials.filter(({ opacity }) => opacity === 0).map(({ id }) => id));
  const points: IAutoMovieVector3[] = [];
  const queries = model.parts.filter(({ material }) => material === null || !clear.has(material))
    .map(({ id }) => {
      const answer = reader.read({ type: "mesh", part: id, state: {} });
      assert.deepEqual(answer.warnings ?? [], []);
      const { mesh } = requireArchetypeFixture(answer);
      const p = mesh.positions;
      for (let i = 0; i < p.length; i += 3)
        points.push({ x: p[i]!, y: p[i + 1]!, z: p[i + 2]! });
      return AutoMovieGeometryMeshInspectionOperations.prepareNearestSurfacePoint(
        p, AutoMovieGeometryMeshTopologyOperations.triangleIndicesOf(mesh, id),
      );
    });
  assert.ok(queries.length > 0);
  return {
    points,
    count: queries.length,
    site: prepared.site,
    affordance: prepared.affordance,
    distance: ({ x, y, z }: IAutoMovieVector3): number => {
      let distance: number = Infinity;
      for (const query of queries) {
        const nearest = query([x, y, z]);
        assert.ok(nearest);
        distance = Math.min(distance, nearest.distance);
      }
      return distance;
    },
  };
}
