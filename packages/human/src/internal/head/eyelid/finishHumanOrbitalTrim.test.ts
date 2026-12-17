import {
  AutoMovieCoreConstruction,
  AutoMovieCoreGeometry,
  AutoMovieCoreMeshCrossingQuery,
} from "@automovie/core";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieHumanBodyLaw } from "../../../generation/anatomy/AutoMovieHumanBodyLaw";
import { AutoMovieHumanEyeGlobe } from "../../../generation/head/eye/AutoMovieHumanEyeGlobe";
import { AutoMovieHumanHeadEyeMargin } from "../../../generation/head/eye/AutoMovieHumanHeadEyeMargin";
import { AutoMovieHumanPreparedSkin } from "../../../skeleton/skin/AutoMovieHumanPreparedSkin";
import { M_AVERAGE } from "../../test/people/M_AVERAGE";

test("the realized eye pockets share the head wall and clear both optical surfaces after registration", (): void => {
  const params = structuredClone(M_AVERAGE.params);
  // Here the pupil projects outside the narrow opening. Radial extrusion
  // from the pupil reverses columns and a fixed-width cut hits the globe.
  const left = params.head.face.eyePair.left;
  left.palpebralFissureLength = 50;
  left.palpebralFissureHeight = 3;
  const source = AutoMovieHumanBodyLaw.prepareSources(params).headSource();
  assert.ok(source.success);
  const head = source.value;
  assert.throws(() => AutoMovieHumanHeadEyeMargin.prepare(head, head.originals(["nose"])));
  const originals = head.originals(["head.mass", "nose"]);
  const openings = AutoMovieHumanHeadEyeMargin.prepare(head, originals);
  const host = AutoMovieCoreConstruction.realize(openings.construction, {
    chord: 0.00005, skin: true, sources: originals.sources,
  });
  assert.deepEqual(host.diagnostics, []);
  assert.equal(host.trims.length, 2);
  assert.ok(host.joins.some((join) => join.name === "blend.nose"));
  const bound = AutoMovieHumanHeadEyeMargin.finish(openings, host);
  const mesh = AutoMovieHumanPreparedSkin.bodyMesh(bound);
  const root = openings.construction.root;
  assert.ok(root.type === "trim");
  const target = root.landmarks[0]!;
  const misbound = {
    ...openings,
    construction: {
      ...openings.construction,
      root: { ...root, landmarks: [{ ...target, x: target.x + 0.001 }, ...root.landmarks.slice(1)] },
    },
  };
  assert.throws(() => AutoMovieHumanHeadEyeMargin.finish(misbound, host));
  const { positions, indices } = mesh;
  const geometry = { positions, indices, normals: null, uvs: null, skin: null };
  assert.deepEqual(AutoMovieCoreMeshCrossingQuery.prepareSelf(geometry)(positions).crossings, []);

  // Every triangle edge incident to the added pockets must cancel exactly
  // once, including the interface to the original, still-open neck mesh.
  const count: number = positions.length / 3;
  const first: number = host.mesh.positions.length / 3;
  const boundary = new Set<number>();
  let stitched: number = 0;
  for (let i: number = 0; i < indices.length; i += 3) {
    for (let j: number = 0; j < 3; j++) {
      const a: number = indices[i + j]!;
      const b: number = indices[i + (j + 1) % 3]!;
      if (i >= host.mesh.indices.length && a < first && b < first) {
        assert.ok(boundary.has(b * count + a));
        stitched++;
      }
      if (!boundary.delete(b * count + a)) {
        assert.ok(!boundary.has(a * count + b));
        boundary.add(a * count + b);
      }
    }
  }
  assert.equal(stitched, openings.lids.reduce((sum, lid) => sum + lid.columns.length, 0));
  for (const key of boundary)
    assert.ok(Math.floor(key / count) < first && key % count < first);
  const { radial, cornealRadius } = AutoMovieHumanEyeGlobe.dimensions;
  const { axial, cornealCentre } = AutoMovieHumanEyeGlobe.derive();
  // Stretch the same mesh along gaze to turn the scleral ellipsoid into
  // a sphere. The nearest triangle then tests the entire surface rather
  // than only the sampled strip vertices.
  const scale: number = radial / axial;
  const sclera = AutoMovieCoreGeometry.createSignedMeshQuery({
    ...geometry,
    positions: positions.map((value, i) => i % 3 === 0 ? value * scale : value),
  }, { boundary: "open" });
  const cornea = AutoMovieCoreGeometry.createSignedMeshQuery(geometry, { boundary: "open" });
  for (const lid of openings.lids) {
    assert.ok(mesh.owners.includes(lid.name));
    const [x, y, z] = lid.globe.centre;
    assert.ok(sclera([x * scale / 1000, y / 1000, -z / 1000]).signedDistance > radial / 1000);
    assert.ok(cornea([(x + cornealCentre) / 1000, y / 1000, -z / 1000]).signedDistance > cornealRadius / 1000);
  }
});
