import {
  AutoMovieGeometryConstruction,
  AutoMovieGeometryMeshCrossingQuery,
  AutoMovieGeometryMeshInspectionOperations as Inspection,
} from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieHumanBodyLaw } from "../../../generation/anatomy/AutoMovieHumanBodyLaw";
import { AutoMovieHumanEyeGlobe } from "../../../generation/head/eye/AutoMovieHumanEyeGlobe";
import { AutoMovieHumanHeadEyeMargin } from "../../../generation/head/eye/AutoMovieHumanHeadEyeMargin";
import { AutoMovieHumanPreparedSkin } from "../../../skeleton/skin/AutoMovieHumanPreparedSkin";
import { humanLoftApertureEvaluate } from "../../loft-sampling/loft-aperture/humanLoftApertureEvaluate";
import { copyHumanSkinSurface } from "../../skin-rig/copyHumanSkinSurface";
import { prepareLocateHumanSkinPoint } from "../../skin-rig/prepareLocateHumanSkinPoint";
import { F_AVERAGE } from "../../test/people/F_AVERAGE";
import { M_AVERAGE } from "../../test/people/M_AVERAGE";
import { HUMAN_HEAD_PRIOR_PRIOR } from "../head-prior/HUMAN_HEAD_PRIOR_PRIOR";

test("each pupil divides its own vertical fissure at the reference margin ratio", () => {
  const params = structuredClone(M_AVERAGE.params);
  params.head.face.eyePair.left.palpebralFissureHeight = 7;
  params.head.face.eyePair.right.palpebralFissureHeight = 11;
  const source = AutoMovieHumanBodyLaw.prepareSources(params).headSource();
  assert.ok(source.success);
  const head = source.value;
  const plan = head.source.layout;
  for (const eye of head.eyes) {
    const opening = plan[eye.side];
    const aperture = AutoMovieHumanHeadEyeMargin.margin(
      plan, HUMAN_HEAD_PRIOR_PRIOR.face, eye, opening, eye.side === "left" ? 1 : -1,
    );
    const offsets = opening.pupilPhases!.map((phase) =>
      humanLoftApertureEvaluate(aperture, phase)[1] - eye.centre[1],
    );
    // Rana 2023, as used by the source fissure. Both distances are in mm.
    const ratio: number = -Math.max(...offsets) / Math.min(...offsets);
    assert.ok(Math.abs(ratio - 3.5 / 5.2) < 1e-10, eye.side + " " + ratio);
  }
});

test("the upper and lower lids wrap the globe up to its projected silhouette at the pupil", () => {
  const source = AutoMovieHumanBodyLaw.prepareSources(F_AVERAGE.params).headSource();
  assert.ok(source.success);
  const head = source.value;
  const openings = AutoMovieHumanHeadEyeMargin.prepare(head, head.originals(["head.mass", "nose"]), "master");
  const root = openings.construction.root;
  assert.ok(root.type === "trim");
  const lid = openings.lids.at(-1)!;
  const [ , y, z ] = lid.globe.centre;
  const radius: number = AutoMovieHumanEyeGlobe.dimensions.radial;
  const crossings: number[] = [];
  for (const [i, a] of root.landmarks.entries()) {
    const b = root.landmarks[(i + 1) % root.landmarks.length]!;
    if ((a.z * 1000 < z) === (b.z * 1000 < z)) continue;
    crossings.push(a.y * 1000 + (b.y - a.y) * (z - a.z * 1000) / (b.z - a.z) - y);
  }
  assert.ok(Math.min(...crossings) <= -radius && Math.max(...crossings) >= radius, String(crossings));
});

test.each(["reference", "master"] as const)("the %s eye pockets share the head wall and clear both optical surfaces after registration", (detail): void => {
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
  const openings = AutoMovieHumanHeadEyeMargin.prepare(head, originals, detail);
  const host = AutoMovieGeometryConstruction.realize(openings.construction, {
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
  assert.deepEqual(AutoMovieGeometryMeshCrossingQuery.prepareSelf(geometry)(positions).crossings, []);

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
  const sclera = Inspection.createSignedMeshQuery({
    ...geometry,
    positions: positions.map((value, i) => i % 3 === 0 ? value * scale : value),
  }, { boundary: "open" });
  const cornea = Inspection.createSignedMeshQuery(geometry, { boundary: "open" });
  const retained = copyHumanSkinSurface(mesh);
  const chart = retained.normalizedCoordinates;
  const locate = prepareLocateHumanSkinPoint({ ...retained, coordinates: chart });
  for (const lid of openings.lids) {
    assert.ok(mesh.owners.includes(lid.name));
    // The fan converges at a single pole. Its final station increment
    // must equal the mean length of the incident meridians in mm.
    const owner: number = mesh.owners.indexOf(lid.name);
    let pole: number = -1;
    for (let i: number = first; i < count; ++i)
      if (mesh.coordinates[3 * i] === owner &&
          (pole === -1 || mesh.coordinates[3 * i + 1]! > mesh.coordinates[3 * pole + 1]!))
        pole = i;
    assert.ok(pole >= first);
    const rim: Set<number> = new Set();
    for (let i: number = host.mesh.indices.length; i < indices.length; i += 3) {
      const triangle: number[] = indices.slice(i, i + 3);
      if (triangle.includes(pole))
        for (const vertex of triangle) if (vertex !== pole) rim.add(vertex);
    }
    assert.equal(rim.size, lid.columns.length);
    // Locate inside every sector of the actual normalized eyelid fan,
    // including the sector that straddles the phase wrap.
    let sectors: number = 0;
    for (let i: number = 0; i < retained.indices.length; i += 3) {
      const triangle = retained.indices.slice(i, i + 3);
      const tip: number = triangle.findIndex((v) =>
        chart[3 * v] === owner && chart[3 * v + 1] === 1);
      if (tip < 0) continue;
      const c: number = triangle[tip]!;
      const a: number = triangle[(tip + 1) % 3]!;
      const b: number = triangle[(tip + 2) % 3]!;
      const p: number = chart[3 * a + 2]!;
      const q: number = chart[3 * b + 2]!;
      const phase: number = p + Math.atan2(Math.sin(q - p), Math.cos(q - p)) / 2;
      const point = locate({
        owner: lid.name,
        station: (chart[3 * a + 1]! + 1) / 2,
        phase: (phase + 2 * Math.PI) % (2 * Math.PI),
      });
      for (const vertex of [a, b, c]) {
        const k: number = point.vertices.indexOf(vertex);
        assert.ok(k >= 0);
        assert.ok(Math.abs(point.weights[k]! - (vertex === c ? 0.5 : 0.25)) < 1e-10);
      }
      ++sectors;
    }
    assert.equal(sectors, lid.columns.length);
    let residual: number = 0;
    for (const vertex of rim) {
      const edge: number = Math.hypot(
        positions[3 * vertex]! - positions[3 * pole]!,
        positions[3 * vertex + 1]! - positions[3 * pole + 1]!,
        positions[3 * vertex + 2]! - positions[3 * pole + 2]!,
      );
      residual += mesh.coordinates[3 * pole + 1]! - mesh.coordinates[3 * vertex + 1]! - edge * 1000;
    }
    assert.ok(Math.abs(residual / rim.size) < 1e-10, String(residual / rim.size));
    const [x, y, z] = lid.globe.centre;
    assert.ok(sclera([x * scale / 1000, y / 1000, -z / 1000]).signedDistance > radial / 1000);
    assert.ok(cornea([(x + cornealCentre) / 1000, y / 1000, -z / 1000]).signedDistance > cornealRadius / 1000);
  }
});
