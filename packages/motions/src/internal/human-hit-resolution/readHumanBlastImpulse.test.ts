import type { IAutoMovieMotionHumanBlast } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readHumanBlastImpulse } from "./readHumanBlastImpulse";

const BLAST: IAutoMovieMotionHumanBlast.IBlast = {
  id: "b",
  point: { x: 0, y: 0, z: 0 },
  time: 1,
  radius: 6,
  impulse: 40,
};

test("falls off with the inverse square of distance beyond one metre", () => {
  assert.equal(readHumanBlastImpulse(BLAST, 1), 40);
  assert.equal(readHumanBlastImpulse(BLAST, 2), 10);
  assert.equal(readHumanBlastImpulse(BLAST, 4), 2.5);
  for (const d of [1.5, 3, 5.5])
    assert.ok(Math.abs(readHumanBlastImpulse(BLAST, d) * d * d - 40) < 1e-12, `${d}`);
});

test("caps the impulse at its one-metre value nearer the blast", () => {
  for (const d of [0, 0.25, 0.999]) assert.equal(readHumanBlastImpulse(BLAST, d), 40, `${d}`);
});

test("scales linearly with the blast's impulse", () => {
  assert.equal(readHumanBlastImpulse({ ...BLAST, impulse: 80 }, 3), 2 * readHumanBlastImpulse(BLAST, 3));
});
