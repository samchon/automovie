import type { IAutoMovieResolvedAssembly, IAutoMovieResolvedLayer } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { matchAssemblyJunction } from "./matchAssemblyJunction";

function stack(...layers: [string, number, number][]): IAutoMovieResolvedAssembly {
  return {
    layers: layers.map(([role, start, end]): IAutoMovieResolvedLayer =>
      ({ role, start, end, thickness: Math.abs(end - start) }) as IAutoMovieResolvedLayer),
  } as IAutoMovieResolvedAssembly;
}

void test("aligns shared roles by span overlap within the tolerance and lists the unmatched ones", (): void => {
  const junction = matchAssemblyJunction({
    left: stack(["board", 0, 0.5], ["stud", 0.5, 1.5], ["insulation", 1.5, 2]),
    right: stack(["board", 0.25, 0.75], ["stud", 1.75, 2.5], ["cladding", 2.5, 3]),
    tolerance: 0.125,
  });
  assert.deepEqual(junction.continuous.map((c) => [c.role, c.overlap, c.aligned]), [
    ["board", 0.25, true],
    ["stud", -0.25, false],
  ]);
  assert.deepEqual(junction.broken, [
    { role: "insulation", side: "left", thickness: 0.5 },
    { role: "cladding", side: "right", thickness: 0.5 },
  ]);
});

void test("refuses a negative tolerance", (): void => {
  assert.throws(() => matchAssemblyJunction({ left: stack(), right: stack(), tolerance: -1 }), /tolerance must be >= 0/);
});

void test("spans and sums a role spent over several layers as one role", (): void => {
  const split = stack(["insulation", 0, 0.5], ["batten", 0.5, 0.75], ["insulation", 0.75, 1]);
  const junction = matchAssemblyJunction({ left: split, right: stack(["insulation", 0, 0.5]), tolerance: 0 });
  assert.deepEqual(junction.continuous, [
    { role: "insulation", left: { min: 0, max: 1 }, right: { min: 0, max: 0.5 }, overlap: 0.5, aligned: true },
  ]);
  assert.deepEqual(junction.broken, [{ role: "batten", side: "left", thickness: 0.25 }]);
  const summed = matchAssemblyJunction({ left: split, right: stack(["stud", 0, 1]), tolerance: 0 });
  assert.deepEqual(summed.broken.find((one) => one.role === "insulation"), { role: "insulation", side: "left", thickness: 0.75 });
});
