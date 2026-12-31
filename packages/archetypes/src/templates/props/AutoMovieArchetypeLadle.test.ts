import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeLadle } from "./AutoMovieArchetypeLadle";

test("stands a ladle on its hook with its bowl open to the front", () => {
  assertObjectPart(AutoMovieArchetypeLadle.part(), { kg: 0.218, size: [undefined, 0.32, undefined], tolerance: 1e-4 });
  readObjects({ ladle: AutoMovieArchetypeLadle.part() }, ({ site }) => {
    assertTriple(site("ladle", "face").at, [0, 0.275, 0], "middle of the bowl");
    assertTriple(site("ladle", "face").out, [0, 0, 1], "the bowl opens to the front");
    assertTriple(site("ladle", "grip").at, [0, 0.23 - 0.06, 0], "hold under the bowl");
    const hook = site("ladle", "hook");
    assertTriple(hook.at, [0, 0.00475, -0.011875], "hook");
    assertTriple(hook.out, [0, 1, 0], "inside of the hook");
  });
});

test("keeps authored ladle height and grip position", () => {
  assertObjectPart(AutoMovieArchetypeLadle.part({
    length: 0.45, bowl: 0.12, gripDiameter: 0.012, gripLength: 0.14, kg: 0.25,
  }), { kg: 0.25, size: [0.12, 0.45, 0.12], tolerance: 1e-4 });
  readObjects({ ladle: AutoMovieArchetypeLadle.part({ length: 0.45, bowl: 0.12, gripDiameter: 0.012, gripLength: 0.14 }) }, ({ site }) => {
    assertTriple(site("ladle", "grip").at, [0, 0.33 - 0.07, 0], "authored grip");
  });
});

test("supports oval ladle bowl via bowlWidth and bowlDepth", () =>
  assertObjectPart(
    AutoMovieArchetypeLadle.part({ length: 0.26, bowl: 0.07, bowlWidth: 0.08, bowlDepth: 0.025, kg: 0.15 }),
    { kg: 0.15, size: [0.08, 0.26, 0.025], tolerance: 1e-4 },
  ));
