import { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieHumanOralAnatomy } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createHumanSkinTubeFace } from "../../test/skin-rig/createHumanSkinTubeFace";
import { humanMouthAccuracy } from "../mouth/humanMouthAccuracy";
import { buildHumanMouthPieces } from "./buildHumanMouthPieces";
import { sketchHumanMouthSac } from "./sketchHumanMouthSac";

for (const scale of [0.8, 1, 1.15])
  test(`the lining holds the tongue and the front of the gums of a face of size ${scale}`, (): void => {
    const mouth: IAutoMovieHumanOralAnatomy = createHumanSkinTubeFace(scale).mouth;
    const sketch: AutoMovieGeometryLoftAssembly.ISketch = sketchHumanMouthSac(mouth, humanMouthAccuracy(1e-4));
    for (const row of sketch.rows) {
      assert.equal(row.length, sketch.rows[0]!.length);
      // The two halves reflect each other exactly.
      row.forEach(([x, y, z], i) => {
        const [rx, ry, rz]: AutoMovieVector3Tuple = row[(row.length - i) % row.length]!;
        assert.deepEqual([rx, ry, Math.abs(rz)], [x, y, Math.abs(z)]);
      });
    }

    const { positions, indices } =
      AutoMovieGeometryLoftAssembly.mesh({ type: "part", name: "sac", sketch });
    // A point lies inside when a line forward from it leaves the closed mesh once more than it enters.
    const inside = (x: number, y: number, z: number): boolean => {
      let crossings: number = 0;
      for (let i = 0; i < indices.length; i += 3) {
        const [a, b, c] = [3 * indices[i]!, 3 * indices[i + 1]!, 3 * indices[i + 2]!];
        const [ay, az, by, bz, cy, cz] = [
          positions[a + 1]! - y, positions[a + 2]! - z, positions[b + 1]! - y, positions[b + 2]! - z,
          positions[c + 1]! - y, positions[c + 2]! - z,
        ];
        const [u, v, w] = [by * cz - bz * cy, cy * az - cz * ay, ay * bz - az * by];
        if ((u < 0 || v < 0 || w < 0) && (u > 0 || v > 0 || w > 0)) continue;
        const ahead: number = (u * positions[a]! + v * positions[b]! + w * positions[c]!) / (u + v + w);
        if (ahead > x) ++crossings;
      }
      return crossings % 2 === 1;
    };
    // Off the edges of the mesh, whose vertices can lie on the midline.
    const nudge: number = 1.234e-4;
    const pieces: Map<string, number[]> =
      new Map(buildHumanMouthPieces(mouth, 1e-4).map(({ name, positions: places }) => [name, places]));
    const tongue: number[] = pieces.get("mouth.tongue")!;
    for (let i = 0; i < tongue.length; i += 3)
      assert.ok(
        inside(1000 * tongue[i]!, 1000 * tongue[i + 1]! + nudge, 1000 * tongue[i + 2]! + nudge),
        `the tongue leaves the lining at ${tongue.slice(i, i + 3).map((v) => 1000 * v)}`,
      );
    // The visible outer faces of the incisors and canines and of their gums.
    for (const tooth of mouth.teeth.filter(({ name }) => /incisor|canine/iu.test(name))) {
      const reach: number = tooth.crown.depth / 2 + 1;
      for (const rise of [-1, 0, 0.5 * tooth.crown.height]) {
        const [x, y, z] = [0, 1, 2].map((k) => tooth.neck[k]! + reach * tooth.out[k]! + rise * tooth.axis[k]!);
        assert.ok(inside(x!, y! + nudge, z! + nudge), `${tooth.name} leaves the lining ${rise} mm from its neck`);
      }
    }
  });


test("the lining follows the roof, floor and sweep of each transverse section", (): void => {
  const mouth = createHumanSkinTubeFace(1).mouth;
  const root = { ...mouth.cavity.at(-1)!, y: 10, up: 3, down: 1, sweep: 1 };
  const short = sketchHumanMouthSac({ ...mouth, cavity: [mouth.cavity[0]!, root] }, 0.1);
  const row = short.rows[0]!;
  assert.deepEqual(row[0]!.slice(0, 2), [root.x, 13]);
  assert.deepEqual(row[row.length / 2]!.slice(0, 2), [root.x, 9]);
  assert.deepEqual(row[row.length / 4], [root.x - 1, 10, -root.width]);
  assert.deepEqual(row[3 * row.length / 4], [root.x - 1, 10, root.width]);
  for (const [x, , z] of row) {
    const share = z / root.width;
    assert.equal(x, root.x - share * share);
  }

  const baseline = sketchHumanMouthSac(mouth, 0.1);
  const cavity = structuredClone(mouth.cavity);
  assert.equal(cavity.length, 5);
  const changed = cavity[1]!;
  changed.up += 1;
  changed.down += 2;
  const edited = sketchHumanMouthSac({ ...mouth, cavity }, 0.1);
  assert.equal(edited.rows.length, baseline.rows.length);
  for (const [i, points] of edited.rows.entries()) {
    if (i !== cavity.length - 2) assert.deepEqual(points, baseline.rows[i]);
    else {
      assert.equal(points[0]![0], changed.x);
      assert.equal(points[0]![1], changed.y + changed.up);
      assert.equal(points[points.length / 2]![1], changed.y - changed.down);
    }
  }
});
