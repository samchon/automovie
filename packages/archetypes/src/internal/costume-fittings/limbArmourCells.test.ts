import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeArmour } from "../../weapons/AutoMovieArchetypeArmour";
import { ZERO } from "../world-axes/ZERO";
import type { IArmourProfileCell } from "./IArmourProfileCell";
import type { IArmourProfileProfile } from "./IArmourProfileProfile";
import { distanceArmourCell } from "./distanceArmourCell";
import { limbArmourCells } from "./limbArmourCells";

const WALL: number = 0.002;

function profile(
  kind: "gauntlet" | "vambrace" | "greave",
  model: AutoMovieArchetypeArmour.Model,
  fitted: boolean,
): IArmourProfileProfile {
  const outer: IAutoMovieVector3 = fitted
    ? { x: 0.084, y: 0.27, z: 0.084 }
    : { x: 0.1, y: 0.27, z: 0.12 };
  return {
    kind,
    model,
    fitted,
    record: { x: 0.1, y: 0.27, z: 0.12 },
    outer,
    inner: { x: outer.x - 2 * WALL, y: outer.y, z: outer.z - 2 * WALL },
    plate: WALL,
    pad: 0,
    wall: WALL,
  };
}

/** A cell's corners in model space, its reuse rotation applied. */
function placed(cell: IArmourProfileCell): readonly IAutoMovieVector3[] {
  const rotation: IArmourProfileCell["rotation"] = cell.rotation;
  return rotation === undefined
    ? cell.points
    : cell.points.map(
        (p: IAutoMovieVector3): IAutoMovieVector3 =>
          AutoMovieEngineQuaternion.rotateVector(rotation, p),
      );
}

function extreme(
  cells: readonly IArmourProfileCell[],
  axis: "x" | "y" | "z",
  sign: 1 | -1,
): number {
  let best: number = -Infinity;
  for (const cell of cells)
    for (const p of placed(cell)) best = Math.max(best, sign * p[axis]);
  return sign * best;
}

function thumb(cells: readonly IArmourProfileCell[]): readonly IArmourProfileCell[] {
  return cells.filter((c: IArmourProfileCell): boolean => c.id.startsWith("thumb-"));
}

describe("limbArmourCells", (): void => {
  test("rings an unfitted guard with sixteen walls meeting its record ellipse", (): void => {
    const cells: readonly IArmourProfileCell[] = limbArmourCells(
      profile("vambrace", "met24896", false),
    );
    assert.equal(cells.length, 16);
    assert.ok(cells.every((c: IArmourProfileCell): boolean => c.id.startsWith("guard-")));
    for (const [axis, half] of [
      ["x", 0.05],
      ["y", 0.135],
      ["z", 0.06],
    ] satisfies ["x" | "y" | "z", number][]) {
      assert.ok(Math.abs(extreme(cells, axis, 1) - half) < 1e-12, axis);
      assert.ok(Math.abs(extreme(cells, axis, -1) + half) < 1e-12, axis);
    }
  });

  test("lays every fitted wall's inner face on the limb's radius", (): void => {
    const fitted: IArmourProfileProfile = profile("greave", "met22970", true);
    const cavity: number = fitted.inner.x / 2;
    for (const cell of limbArmourCells(fitted)) {
      const points: readonly IAutoMovieVector3[] = placed(cell);
      const inner: readonly IAutoMovieVector3[] = points.slice(points.length / 2);
      assert.ok(Math.abs(distanceArmourCell(inner, ZERO) - cavity) < 1e-9, cell.id);
    }
  });

  test("stops a gauntlet's cuff a third below its top and puts the thumb on the record's side", (): void => {
    const left: readonly IArmourProfileCell[] = limbArmourCells(
      profile("gauntlet", "met23255", false),
    );
    const cuff: readonly IArmourProfileCell[] = left.filter(
      (c: IArmourProfileCell): boolean => c.id.startsWith("cuff-"),
    );
    assert.equal(cuff.length, 16);
    assert.ok(Math.abs(extreme(cuff, "y", 1) + 0.135 / 3) < 1e-12);
    assert.equal(left.length, 16 + 10);
    assert.ok(extreme(thumb(left), "x", -1) > 0, "met23255's thumb toward +X");
    const right: readonly IArmourProfileCell[] = limbArmourCells(
      profile("gauntlet", "met23256", false),
    );
    assert.ok(extreme(thumb(right), "x", 1) < 0, "met23256 mirrors its hand");
  });
});
