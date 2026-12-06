import type { IAutoMovieViolationAppendSink } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { validateSoftParticleArrayLength } from "./validateSoftParticleArrayLength";

function sink(): { out: IAutoMovieViolationAppendSink; pushed: unknown[][] } {
  const pushed: unknown[][] = [];
  return { out: { push: (...args): void => void pushed.push(args) }, pushed };
}

test("admits an array of exactly the lattice's length", () => {
  const { out, pushed } = sink();
  validateSoftParticleArrayLength(out, "$input.mass", "mass", 6, 6);
  validateSoftParticleArrayLength(out, "$input.mass", "mass", 0, 0);
  assert.deepEqual(pushed, []);
});

test("refuses a shorter or longer array as a type", () => {
  const { out, pushed } = sink();
  validateSoftParticleArrayLength(out, "$input.rest", "rest", 5, 6);
  validateSoftParticleArrayLength(out, "$input.uvs", "uvs", 9, 8);
  assert.deepEqual(pushed, [
    ["type", "$input.rest", "rest must hold exactly 6 values, but held 5", 5],
    ["type", "$input.uvs", "uvs must hold exactly 8 values, but held 9", 9],
  ]);
});
