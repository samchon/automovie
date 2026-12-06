import { AutoMovieEngineVector3 } from "@automovie/engine";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { BedConstructionPlatformContact } from "./BedConstructionPlatformContact";
import { drawBedConstruction } from "./drawBedConstruction";
import { sidesCareBedConstruction } from "./sidesCareBedConstruction";

const SIDES: readonly ["leftSide" | "rightSide", number][] = [
  ["leftSide", 1],
  ["rightSide", -1],
];

function near(actual: number, expected: number, label: string): void {
  assert.ok(Math.abs(actual - expected) <= 1e-12, `${label}: ${actual}, ${expected} expected`);
}

describe("sidesCareBedConstruction", (): void => {
  test("seats each long edge of a 1 m by 2 m surface at its half width, facing out along -Z for +X", (): void => {
    const { builder } = drawBedConstruction<BedConstructionPlatformContact>("single", {}, 1);
    builder.box("mattress", AutoMovieEngineVector3.create(1, 0.2, 2), AutoMovieEngineVector3.create(0, 0.4, 0));
    sidesCareBedConstruction(builder, 1, 2, 0.5);
    const bed = builder.build(40);
    for (const [id, sign] of SIDES) {
      const seat = bed.affordance(id);
      near(seat.frame.translation.x, sign * 0.5, `${id} x`);
      near(seat.frame.translation.y, 0.5, `${id} height`);
      near(seat.frame.translation.z, 0, `${id} z`);
      assert.equal(seat.kind, "seat");
      assert.equal(seat.width, 2);
      assert.equal(seat.depth, 0.5);
      const up = AutoMovieArchetypeFrame.axis(seat.frame, "y");
      const along = AutoMovieArchetypeFrame.axis(seat.frame, "x");
      near(up.y, 1, `${id} up`);
      near(along.z, -sign, `${id} along`);
    }
  });
});
