import type { IAutoMovieResolvedAssembly, IAutoMovieResolvedLayer } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { rolesOf } from "./rolesOf";

function resolved(role: string, start: number, end: number): IAutoMovieResolvedLayer {
  return { role, start, end, thickness: Math.abs(end - start) } as IAutoMovieResolvedLayer;
}

void test("folds layers sharing a role into one hull with summed thickness, in first-seen order", (): void => {
  const roles = rolesOf({
    layers: [resolved("board", 0, 0.25), resolved("stud", 0.25, 1.25), resolved("board", 1.25, 1.5)],
  } as IAutoMovieResolvedAssembly);
  assert.deepEqual([...roles.keys()], ["board", "stud"]);
  assert.deepEqual(roles.get("board"), { min: 0, max: 1.5, thickness: 0.5 });
});

void test("orders the endpoints of a negative-sense layer", (): void => {
  const roles = rolesOf({ layers: [resolved("skin", 0, -0.02)] } as IAutoMovieResolvedAssembly);
  assert.deepEqual(roles.get("skin"), { min: -0.02, max: 0, thickness: 0.02 });
});
