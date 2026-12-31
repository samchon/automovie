import { AutoMovieGeometryLoftAssembly, AutoMovieGeometryMath, AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieHumanOralAnatomy } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_SKIN_ACCURACY } from "../../skin-rig/HUMAN_SKIN_ACCURACY";
import { createHumanSkinTubeFace } from "../../test/skin-rig/createHumanSkinTubeFace";
import { humanMouthAccuracy } from "../mouth/humanMouthAccuracy";
import { HUMAN_MOUTH_PRIOR_GINGIVA } from "../mouth-prior/HUMAN_MOUTH_PRIOR_GINGIVA";
import { sketchHumanMouthSac } from "./sketchHumanMouthSac";
import { sketchHumanTongue } from "./sketchHumanTongue";

test.each([0.8, 1, 1.15])("the anterior turn of the lining keeps its chord inside the gum allowance at size %s", (scale) => {
  const mouth = createHumanSkinTubeFace(scale).mouth;
  const radius = HUMAN_MOUTH_PRIOR_GINGIVA;
  // The anterior roll is a quarter circle of one attached gum. For a
  // chord to miss its arc by at most the allowance, half that chord fits
  // inside the circle at one allowance in from the rim.
  for (const step of [HUMAN_SKIN_ACCURACY, HUMAN_SKIN_ACCURACY / 2]) {
    const accuracy = humanMouthAccuracy(step);
    const { detail } = sketchHumanMouthSac(mouth, accuracy);
    assert.ok(detail > 0 && AutoMovieGeometryMath.hypot(detail / 2, radius - accuracy) <= radius,
      JSON.stringify({ accuracy, detail, radius }));
  }
});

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
    const { positions: tongue } = AutoMovieGeometryLoftAssembly.mesh({
      type: "part", name: "mouth.tongue",
      sketch: sketchHumanTongue(mouth.tongue, humanMouthAccuracy(1e-4)),
    });
    for (let i = 0; i < tongue.length; i += 3)
      assert.ok(
        inside(tongue[i]!, tongue[i + 1]! + nudge, tongue[i + 2]! + nudge),
        `the tongue leaves the lining at ${tongue.slice(i, i + 3)}`,
      );
    // The visible outer faces of the incisors and canines and of their gums.
    const depth = AutoMovieGeometryLoftAssembly.prepareDistance(sketch);
    const left: string[] = mouth.teeth.filter(({ name }) => /incisor|canine/iu.test(name)).flatMap((tooth) => {
      const reach: number = tooth.crown.depth / 2 + 1;
      return [-1, 0, 0.5 * tooth.crown.height].flatMap((rise) => {
        const [x, y, z] = [0, 1, 2].map((k) => tooth.neck[k]! + reach * tooth.out[k]! + rise * tooth.axis[k]!) as AutoMovieVector3Tuple;
        return inside(x, y + nudge, z + nudge) ? [] : [`${tooth.name} ${rise} mm from its neck by ${depth([x, y, z]).toFixed(2)} mm`];
      });
    });
    assert.deepEqual(left, [], "teeth leave the lining");
  });


test.each([0, 6.5])("the canine cut owns both wall points and its neighbours face out with %s mm sweep", (sweep) => {
  const mouth = createHumanSkinTubeFace().mouth;
  const x = [105, 102, 96, 89, 82, 75, 68];
  const z = [3, 9, 16, 19, 22, 25, 28];
  const teeth = (["upper", "lower"] as const).flatMap((jaw) =>
    mouth.teeth.filter((tooth) => tooth.side === "right" && tooth.jaw === jaw)
      .slice(0, x.length).map((tooth, i): typeof tooth => ({
        ...tooth, crown: { ...tooth.crown, depth: 8 },
        neck: [x[i]!, jaw === "upper" ? 1518 : 1498, z[i]!],
        out: i < 2 ? [1, 0, 0] : [0, 0, 1],
        along: i < 2 ? [0, 0, 1] : [-1, 0, 0],
        axis: [0, jaw === "upper" ? -1 : 1, 0],
      })));
  const cavity = [96, 89, 75, 68, 55].map((at, i) => ({
    x: at, y: 1508, up: 12, down: 12, width: 21, sweep: i === 0 ? sweep : 0,
  }));
  const { rows } = sketchHumanMouthSac({ ...mouth, teeth, cavity }, 0.1);
  const cut = cavity.length - 1;
  const quarter = rows[cut]!.length / 4;
  for (const sign of [-1, 1]) {
    const column = sign < 0 ? quarter : 3 * quarter;
    // Between the jaws the wall lies in the middle of both, 7 mm outside the upper necks and 6 outside the lower.
    assert.deepEqual(rows[cut - 1]![column], [89, 1508.5, sign * 25.5]);
    const canine = rows[cut]![column]!;
    if (sweep === 0) assert.deepEqual(canine, [96, 1508.5, sign * 22.5]);
    else {
      // The gum pushes the wall 1.5 mm past the declared 21 mm half
      // width. At 6.5 mm sweep the wall recedes past the premolar
      // while the point at the declared width still lies ahead.
      assert.deepEqual(canine.slice(1), [1508.5, sign * 22.5]);
      assert.equal(rows[cut]![0]![0], 96);
      const recession: number = sweep * (22.5 * 22.5) / (21 * 21);
      assert.ok(Math.abs(canine[0] - (96 - recession)) < 1e-12);
      assert.ok(canine[0] < 89 && 96 - sweep > 89);
    }
    // Either diagonal must give two outward triangles. The four
    // corner cross products also reject a collapsed edge.
    for (const i of [cut - 1, cut, cut + 1]) for (const j of [column - 1, column]) {
      const a = rows[i]![j]!;
      const b = rows[i + 1]![j]!;
      const c = rows[i + 1]![j + 1]!;
      const d = rows[i]![j + 1]!;
      for (const [p, q, r] of [[a, b, c], [b, c, d], [c, d, a], [d, a, b]] as const)
        assert.ok(AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.cross(AutoMovieGeometrySolidVector.sub(q, p), AutoMovieGeometrySolidVector.sub(r, p)), [1, 0, sign]) > 0,
          JSON.stringify({ i, j, p, q, r }));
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
  const canine = { ...mouth.cavity[0]!, x: mouth.cavity[0]!.x + 1, width: 32, sweep: 2 };
  const changedFront = sketchHumanMouthSac({ ...mouth, cavity: [canine, ...mouth.cavity.slice(1)] }, 0.1);
  assert.equal(changedFront.rows.length, baseline.rows.length);
  for (const [i, points] of changedFront.rows.entries()) {
    if (i !== mouth.cavity.length - 1) assert.deepEqual(points, baseline.rows[i]);
    else {
      assert.equal(points[0]![1], canine.y + canine.up);
      assert.equal(points[points.length / 2]![1], canine.y - canine.down);
      assert.equal(points[points.length / 4]![2], -canine.width);
      for (const [x, , z] of points) {
        const share = z / canine.width;
        assert.equal(x, canine.x - canine.sweep * share * share);
      }
    }
  }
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
