import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IArmourProfileCell } from "./IArmourProfileCell";
import type { IArmourProfileProfile } from "./IArmourProfileProfile";
import { torsoArmourCells } from "./torsoArmourCells";

function profile(kind: "cuirass" | "mail"): IArmourProfileProfile {
  const record: IAutoMovieVector3 =
    kind === "mail" ? { x: 1.2, y: 0.9, z: 0.3 } : { x: 0.3, y: 0.36, z: 0.3 };
  return {
    kind,
    model: kind === "mail" ? "met34324" : "met22359",
    fitted: false,
    record,
    outer: record,
    inner: { x: record.x - 0.004, y: record.y, z: record.z - 0.004 },
    plate: kind === "mail" ? 0 : 0.002,
    pad: 0,
    wall: 0.002,
  };
}

function low(cell: IArmourProfileCell, axis: "x" | "y" | "z"): number {
  return Math.min(...cell.points.map((p: IAutoMovieVector3): number => p[axis]));
}

function high(cell: IArmourProfileCell, axis: "x" | "y" | "z"): number {
  return Math.max(...cell.points.map((p: IAutoMovieVector3): number => p[axis]));
}

function least(cells: readonly IArmourProfileCell[], axis: "x" | "y" | "z"): number {
  return Math.min(...cells.map((cell: IArmourProfileCell): number => low(cell, axis)));
}

function most(cells: readonly IArmourProfileCell[], axis: "x" | "y" | "z"): number {
  return Math.max(...cells.map((cell: IArmourProfileCell): number => high(cell, axis)));
}

function covered(cells: readonly IArmourProfileCell[], p: IAutoMovieVector3): boolean {
  return cells.some((cell: IArmourProfileCell): boolean =>
    (["x", "y", "z"] satisfies ("x" | "y" | "z")[]).every(
      (axis: "x" | "y" | "z"): boolean =>
        low(cell, axis) <= p[axis] && p[axis] <= high(cell, axis),
    ),
  );
}

describe("torsoArmourCells", (): void => {
  test("walls a cuirass to its outer envelope and keeps the body's cavity open", (): void => {
    const cells: readonly IArmourProfileCell[] = torsoArmourCells(profile("cuirass"));
    assert.equal(cells.length, 8);
    assert.equal(new Set(cells.map((c: IArmourProfileCell): string => c.id)).size, 8);
    for (const [axis, half] of [
      ["x", 0.15],
      ["y", 0.18],
      ["z", 0.15],
    ] satisfies ["x" | "y" | "z", number][]) {
      assert.ok(Math.abs(least(cells, axis) + half) < 1e-12);
      assert.ok(Math.abs(most(cells, axis) - half) < 1e-12);
    }
    assert.equal(covered(cells, { x: 0, y: 0, z: 0 }), false, "cavity");
    assert.equal(covered(cells, { x: 0, y: 0, z: 0.149 }), true, "front wall");
    // The neck opening is a third of the breadth by a sixth of the height.
    assert.equal(covered(cells, { x: 0, y: 0.179, z: 0.149 }), false, "neck");
    assert.equal(covered(cells, { x: 0.06, y: 0.179, z: 0.149 }), true, "shoulder");
    // The side walls stop a third of the height below the top, for the arms.
    assert.equal(covered(cells, { x: 0.149, y: 0.1, z: 0 }), false, "armhole");
    assert.equal(covered(cells, { x: 0.149, y: 0, z: 0 }), true, "side");
  });

  test("hangs hollow sleeves from a shirt out to its record spread", (): void => {
    const cells: readonly IArmourProfileCell[] = torsoArmourCells(profile("mail"));
    assert.equal(cells.length, 16);
    assert.ok(Math.abs(most(cells, "x") - 0.6) < 1e-12);
    assert.ok(Math.abs(least(cells, "x") + 0.6) < 1e-12);
    // The body is a third of the spread; the sleeve is hollow along its axis.
    assert.equal(covered(cells, { x: 0.4, y: 0.4, z: 0 }), false, "sleeve bore");
    assert.equal(covered(cells, { x: 0.4, y: 0.449, z: 0 }), true, "sleeve top");
  });
});
