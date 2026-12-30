import assert from "node:assert/strict";
import { test } from "vitest";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { type IObjectFixture, readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeMoldedCrate as MoldedCrate } from "./AutoMovieArchetypeMoldedCrate";

function size(read: IObjectFixture, id: string, expected: readonly [number, number, number]): void {
  const { min, max } = read.extent(id);
  assertTriple([max.x - min.x, max.y - min.y, max.z - min.z], expected, id, 1e-6);
}

test("a crate without hand holds loses all four grips and keeps its stated size and mass", () => {
  const box = { width: 0.5, height: 0.3, depth: 0.4, kg: 2.3 };
  readObjects({ open: MoldedCrate.part(box), plain: MoldedCrate.part({ ...box, handHolds: false }) }, (read) => {
    for (const id of ["open", "plain"]) {
      size(read, id, [0.5, 0.3, 0.4]);
      assertNear(read.weigh(id).mass, 2.3, id);
      assertTriple(read.site(id, "inside").at, [0, 0.036, 0], "base");
    }
    const grips = ["frontLeftGrip", "frontRightGrip", "rearLeftGrip", "rearRightGrip"];
    assert.deepEqual(read.sites("open").filter((name) => name.endsWith("Grip")).sort(), grips);
    assert.deepEqual(read.sites("plain").slice().sort(), read.sites("open").filter((name) => !grips.includes(name)).sort());
    assertTriple(read.site("open", "frontLeftGrip").at, [0.238, 0.285, 0.135], "front corner");
  });
});
