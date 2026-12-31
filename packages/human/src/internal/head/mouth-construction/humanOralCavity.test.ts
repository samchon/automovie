import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieHumanOralAnatomy } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createHumanSkinTubeFace } from "../../test/skin-rig/createHumanSkinTubeFace";
import { humanMouthCreate } from "../mouth/humanMouthCreate";
import { sketchHumanMouthSac } from "./sketchHumanMouthSac";

const { teeth, tongue, cavity, palate, pharynx }: IAutoMovieHumanOralAnatomy =
  createHumanSkinTubeFace().mouth;

test("checks humanOralCavity against an independent control", () => {
  const draw = (occlusalCant: number, missing: boolean) => {
    const mouth = humanMouthCreate({
      stomion: 1508, width: 25, upper: 8, lower: 10, subnasale: 1528,
      menton: [85, 1453], cervical: [55, 1453], jaw: [10, 1528],
      sex: 1, accuracy: 1e-4, gonion: 0, contact: () => 1508,
      front: (y) => y === 1508 ? 100 : 101,
      dentition: {
        occlusalCant, palatalIndex: 0.55,
        missing: missing ? ["upper.left.firstMolar", "upper.right.firstMolar"] : [],
      },
    }).mouth;
    // Locate the vault by the two sockets, even with neither crown.
    // Project the incisal plane to the cusp to obtain an independent
    // reference for its height.
    const left = mouth.teeth.find((t) => t.name === "upper.left.firstMolar")!;
    const right = mouth.teeth.find((t) => t.name === "upper.right.firstMolar")!;
    assert.equal(left.crown.missing ?? false, missing);
    assert.equal(right.crown.missing ?? false, missing);
    const x = right.neck[0] + right.axis[0] * right.crown.height;
    const plane = mouth.edge[1] + (mouth.edge[0] - x) * AutoMovieGeometryMath.tan(occlusalCant * Math.PI / 180);
    const height = plane + 0.55 * (right.neck[2] - left.neck[2]);
    assert.ok(height > mouth.tongue.dorsum + 2);
    assert.ok(Math.abs(mouth.palate[1] - height) < 1e-9);
    const vault = mouth.cavity.findIndex((row) => row.x === right.neck[0]);
    assert.ok(vault > 0);
    const { rows } = sketchHumanMouthSac(mouth, 0.1);
    const ring = rows[mouth.cavity.length - 1 - vault]!;
    const roof = ring[0]!;
    const floor = ring[ring.length / 2]!;
    assert.equal(roof[0], right.neck[0]);
    assert.ok(Math.abs(roof[1] - height) < 1e-9);
    assert.ok(Math.abs(floor[1] - (mouth.tongue.floor - 2)) < 1e-9);
    return mouth.palate;
  };
  const level = draw(0, false);
  const raised = draw(5, false);
  assert.ok(raised[1] > level[1]);
  assert.deepEqual(draw(5, true), raised);
  assert.deepEqual(draw(0, false), level);
});

test("the cavity encloses the upper crowns beside it and the resting tongue", (): void => {
  const upper = teeth.filter((t) => t.jaw === "upper" && t.side === "right");
  // All sections except the root of the tongue stand at tooth necks.
  const stations = cavity.slice(0, -1);
  assert.ok(stations.length > 0);
  for (const section of stations) {
    const beside = upper.filter(({ neck }) => section.x === neck[0]);
    assert.ok(beside.length > 0, JSON.stringify(section));
    for (const { neck, out, crown, name } of beside)
      assert.ok(section.width > neck[2] + (out[2] * crown.depth) / 2, name);
  }
  for (const { y, up, down } of cavity) {
    assert.ok(y - down < tongue.floor);
    assert.ok(up > 0 && down > 0);
  }
});

test("the roof is highest at the molars, clears the dorsum and falls to the pharynx", (): void => {
  const roofs: number[] = cavity.map(({ y, up }) => y + up);
  const [back, front] = [roofs.at(-1)!, roofs[0]!];
  assert.ok(palate[1] > tongue.dorsum);
  assert.ok(Math.abs(Math.max(...roofs) - palate[1]) < 1e-9);
  assert.ok(front < palate[1] && back > tongue.dorsum && back <= palate[1]);
  // The sections run from the front to the root of the tongue, and the pharynx opens behind it.
  for (let i = 1; i < cavity.length; ++i) assert.ok(cavity[i]!.x < cavity[i - 1]!.x);
  assert.ok(pharynx[0] < tongue.back);
});
