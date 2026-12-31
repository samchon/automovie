import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeFork } from "./AutoMovieArchetypeFork";

test("stands a fork on its butt with its tines up", () => {
  assertObjectPart(AutoMovieArchetypeFork.part(), { kg: 0.045, size: [0.025, 0.19, undefined] });
  readObjects({ fork: AutoMovieArchetypeFork.part() }, ({ site }) => {
    const { at, out, along } = site("fork", "face");
    assertTriple(at, [0, 0.19, 0], "ends of the tines");
    assertTriple(out, [0, 1, 0], "along the fork");
    assertTriple(along, [1, 0, 0], "across the tines");
    assertTriple(site("fork", "grip").at, [0, 0.145 - 0.06, 0], "grip");
  });
});

test("honours authored fork geometry, grip length and measured total mass", () => {
  assertObjectPart(AutoMovieArchetypeFork.part({
    length: 0.2, blade: 0.05, bladeWidth: 0.03, tineLength: 0.03, sheet: 0.002,
    gripDiameter: 0.01, gripLength: 0.1, kg: 0.04,
  }), { kg: 0.04, size: [0.03, 0.2, 0.002] });
  readObjects({ fork: AutoMovieArchetypeFork.part({ length: 0.2, blade: 0.05, gripLength: 0.09 }) }, ({ site }) => {
    assertTriple(site("fork", "grip").at, [0, 0.15 - 0.045, 0], "authored grip");
  });
});
