import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { GLANCE_AWAY_RANGE } from "./GLANCE_AWAY_RANGE";
import { glanceAway } from "./glanceAway";

test("aims at a performer-frame point at the personal range, off the eye line by the eye share", () => {
  for (const direction of ["left", "right", "up", "down", "diagonal"] as const) {
    const target = glanceAway(1.6, direction, 1);
    assert.equal(target.kind, "point");
    if (target.kind !== "point") continue;
    assert.equal(target.frame, "performer");
    const { x, y, z } = target.at;
    // Every aversion lies on the sphere of the range about the eyes, ahead of them.
    assert.ok(nclose(Math.hypot(x, y - 1.6, z), GLANCE_AWAY_RANGE, 1e-12), direction);
    assert.ok(z > 0, direction);
  }
});

test("turns left to +X and up above the eyes", () => {
  const left = glanceAway(1.6, "left", 1);
  const up = glanceAway(1.6, "up", 1);
  assert.ok(left.kind === "point" && left.at.x > 0 && left.at.y === 1.6);
  assert.ok(up.kind === "point" && up.at.y > 1.6 && up.at.x === 0);
});
