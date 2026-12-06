import type { IAutoMovieAffordance, IAutoMovieVector3 } from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { atSiteArchetype } from "./atSiteArchetype";

const AT: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
const TREAD: IAutoMovieAffordance = {
  id: "tread",
  kind: "stirrup",
  frame: AutoMovieArchetypeFrame.upright(AT),
  extent: null,
  width: 0.2,
  depth: 0.05,
};

test("spreads a stirrup tread across its width and depth", (): void => {
  for (const [u, v, x, z] of [
    [0.5, 0, 0, 0.975],
    [0.5, 1, 0, 1.025],
    [0, 0.5, -0.1, 1],
    [1, 0.5, 0.1, 1],
  ] satisfies [number, number, number, number][])
    near(atSiteArchetype("fixture", TREAD, u, v).translation, { x, y: 0, z });
});

test("keeps a depthless tread on its centreline", (): void => {
  const loop: IAutoMovieAffordance = { ...TREAD, id: "loop", depth: undefined };
  for (const v of [0, 1])
    near(atSiteArchetype("fixture", loop, 0.5, v).translation, AT);
});

test("refuses a coordinate outside zero through one by its affordance axis", (): void => {
  for (const [axis, u, v] of [
    ["u", 1.5, 0.5],
    ["v", 0.5, -0.5],
  ] satisfies ["u" | "v", number, number][])
    assert.throws(() => atSiteArchetype("fixture", TREAD, u, v), {
      name: "AutoMovieArchetypeRefusal",
      kind: "site",
      axis: `tread.${axis}`,
      feasible: { kind: "range", minimum: 0, maximum: 1, unit: "" },
    });
});

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(
    vclose(actual, expected, 1e-12),
    `Expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`,
  );
}
