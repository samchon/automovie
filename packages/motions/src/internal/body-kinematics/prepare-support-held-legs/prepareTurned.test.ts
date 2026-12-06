import { AutoMovieEngineHingedArmSwivel } from "@automovie/engine";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareTurned } from "./prepareTurned";

test("blends the swivel on its shortest arc, including across the wrap", () => {
  const across = prepareTurned({ branch: 1, swivel: 170, tolerance: 1 }, { branch: 1, swivel: -170, tolerance: 1 })!;
  assert.deepEqual(across(0), { branch: 1, swivel: 170, tolerance: AutoMovieEngineHingedArmSwivel.RESOLUTION });
  assert.equal(across(0.5).swivel, 180);
  assert.equal(across(1).swivel, 190);
  const plain = prepareTurned({ branch: -1, swivel: 10, tolerance: 1 }, { branch: -1, swivel: 50, tolerance: 1 })!;
  assert.equal(plain(0.25).swivel, 20);
});

test("blends nothing across branches or with an end missing", () => {
  const a = { branch: 1 as const, swivel: 0, tolerance: 1 };
  assert.equal(prepareTurned(a, { ...a, branch: -1 }), undefined);
  assert.equal(prepareTurned(undefined, a), undefined);
  assert.equal(prepareTurned(a, undefined), undefined);
});
