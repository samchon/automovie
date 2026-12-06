import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { degrees } from "./degrees";

test("inverts the cosine to degrees at its closed-form angles", () => {
  for (const [cosine, angle] of [[1, 0], [Math.SQRT1_2, 45], [0.5, 60], [0, 90], [-1, 180]] as const)
    assert.ok(Math.abs(degrees(cosine) - angle) < 1e-12, `${cosine}`);
});

test("clamps a rounded cosine beyond the unit interval onto its end", () => {
  assert.equal(degrees(1 + 1e-12), 0);
  assert.equal(degrees(-1 - 1e-12), 180);
});
