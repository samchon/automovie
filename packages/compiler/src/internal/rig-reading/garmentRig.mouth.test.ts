import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieGarmentDeclaration, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieKinematicsRigMaking } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompiler } from "../../AutoMovieCompiler";

/** A tube of alike panels that are sewn side to side in a ring, with a mouth at its foot. */
const tubeOf = (count: number): IAutoMovieGarmentDeclaration => ({
  type: "garment", id: "tube", name: "tube", density: 0.3, spacing: 0.06,
  pieces: Array.from({ length: count }, (_, index) => ({
    id: `panel${index}`, grain: { x: 0, y: 1 },
    runs: [
      { id: "foot", from: { x: 0, y: 0 }, allowance: 0, opening: "mouth" },
      { id: "right", from: { x: 0.1, y: 0 }, allowance: 0 },
      { id: "head", from: { x: 0.1, y: 0.2 }, allowance: 0, opening: "head" },
      { id: "left", from: { x: 0, y: 0.2 }, allowance: 0 },
    ],
  })),
  seams: Array.from({ length: count }, (_, index) => ({
    id: `seam${index}`,
    a: [{ panel: `panel${index}`, edge: "right", from: 0, to: 1 }],
    b: [{ panel: `panel${(index + 1) % count}`, edge: "left", from: 1, to: 0 }],
  })),
  sites: [{ type: "socket", id: "in", depth: 0.2, at: { type: "opening", opening: "mouth" } }],
});

describe("The mouth of a garment that nobody wears", (): void => {
  // Panels that are folded onto each other bring the rim of the mouth onto one line.
  test.each([2, 4, 6])("keeps its site where %i panels lie folded, and leads away from the cloth", (count): void => {
    const compiler = new AutoMovieCompiler();
    try {
      const cut = compiler.model.product(tubeOf(count), { type: "cut" });
      assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
      const { value: rig, warnings } = AutoMovieKinematicsRigMaking.garment("tube", cut.value);
      const [sheet] = rig?.loose ?? [];
      assert.ok(sheet?.type === "sheet");
      const site = rig!.sites!.find(({ id }) => id === "tube/in");
      assert.ok(site?.on.type === "loose" && site.on.rotation !== undefined, JSON.stringify(warnings));
      const middleOf = (points: readonly { readonly index: number; readonly weight: number }[]): IAutoMovieVector3 => {
        const along = (axis: number): number => points.reduce((sum, { index, weight }) => sum + weight * sheet.rest[3 * index + axis]!, 0);
        return { x: along(0), y: along(1), z: along(2) };
      };
      const size: number = sheet.rest.length / 3;
      const [mouth, cloth] = [middleOf(site.on.points), middleOf(Array.from({ length: size }, (_, index) => ({ index, weight: 1 / size })))];
      const out: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(site.on.rotation, { x: 0, y: 1, z: 0 });
      const away: number = out.x * (mouth.x - cloth.x) + out.y * (mouth.y - cloth.y) + out.z * (mouth.z - cloth.z);
      // The cloth lies 0.2 m deep behind its mouth, so its middle is half of that away.
      assert.ok(away >= 0.09, `the mouth leads ${away} m away from the middle of the cloth`);
    } finally {
      compiler.close();
    }
  });
});
