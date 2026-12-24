import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createSignedMeshQuery } from "../mesh-signed-query/createSignedMeshQuery";
import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftMesh } from "./ILoftMesh";
import type { ILoftSolid } from "./ILoftSolid";
import { contourLoftComposition } from "./contourLoftComposition";
import { prepareLoftSolid } from "./prepareLoftSolid";

/** A ball of radius 10 around a place on the x axis. */
function ball(x: number): ILoftSolid {
  return prepareLoftSolid({
    detail: 1.5,
    rows: [1, 2, 3, 4, 5, 6, 7].map((i) => {
      const level: number = Math.PI * i / 8;
      return Array.from({ length: 16 }, (_, j): AutoMovieVector3Tuple => {
        const turn: number = Math.PI * j / 8;
        const wide: number = 10 * Math.sin(level);
        return [x + wide * Math.cos(turn), -10 * Math.cos(level), wide * Math.sin(turn)];
      });
    }),
    start: [x, -10, 0],
    end: [x, 10, 0],
  });
}

const part = (name: string, solid: ILoftSolid, mirrored: boolean = false): ILoftComposition.IPart =>
  ({ type: "part", name, solid, mirrored, root: 0 });

test("a symmetric composition keeps each half on its own side of the plane, however narrow its crease", () => {
  // The balls meet in a circle of the radius sqrt(100 - x * x), from 6 down to 2.
  for (const x of [8, 9, 9.5, 9.8]) {
    const solid: ILoftSolid = ball(x);
    const mesh: ILoftMesh = contourLoftComposition({
      type: "union", radius: 0.2, children: [part("ball", solid), part("ball.right", solid, true)],
    }, true);
    const half: number = mesh.positions.length / 2;
    for (let i = 0; i < half; i += 3) {
      assert.ok(mesh.positions[i]! > 0, `vertex ${i / 3} of ${x} lies at ${mesh.positions[i]}`);
      assert.equal(mesh.positions[half + i], -mesh.positions[i]!);
      assert.equal(mesh.positions[half + i + 1], mesh.positions[i + 1]);
      assert.equal(mesh.positions[half + i + 2], mesh.positions[i + 2]);
    }
    // The faces across the plane keep their winding, so the closed mesh has one inside.
    const query = createSignedMeshQuery({
      positions: [...mesh.positions], normals: null, uvs: null, indices: [...mesh.indices], skin: null,
    }, { boundary: "closed" });
    assert.ok(query);
  }
});
