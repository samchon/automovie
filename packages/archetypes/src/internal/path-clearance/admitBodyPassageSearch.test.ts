import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { admitBodyPassageSearch } from "./admitBodyPassageSearch";

const at = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x, y, z });
const body = (outline: IAutoMovieVector3[], extra: { id?: string; margin?: number; radius?: number } = {}) => ({
  id: extra.id ?? "cart",
  margin: extra.margin ?? 0.1,
  footprint: { outline, radius: extra.radius ?? 0.05 },
});

test("hulls the outline on the floor, dropping inner points, and keeps radius and margin", (): void => {
  const names = new Set<string>();
  const hull = admitBodyPassageSearch("passage", "subject", body([at(0, 1, 0), at(2, 0, 0), at(1, 3, 1), at(2, 0, 2), at(0, 0, 2)]), names);
  assert.equal(hull.points.length, 4);
  assert.ok(hull.points.every((point) => point.y === 0));
  assert.equal(hull.points.some((point) => point.x === 1 && point.z === 1), false);
  assert.deepEqual([hull.radius, hull.margin], [0.05, 0.1]);
  assert.deepEqual([...names], ["cart"]);
});

test("refuses an empty or repeated name, a negative margin or radius and an empty outline", (): void => {
  const square = [at(0, 0, 0), at(1, 0, 0), at(1, 0, 1)];
  const cases: Array<[ReturnType<typeof body>, string]> = [
    [body(square, { id: "" }), "subject.id"],
    [body(square, { id: "taken" }), "subject.id"],
    [body(square, { margin: -0.01 }), "subject.margin"],
    [body(square, { radius: -0.01 }), "subject.footprint.radius"],
    [body([]), "subject.footprint.outline"],
  ];
  for (const [candidate, axis] of cases)
    assert.throws(() => admitBodyPassageSearch("passage", "subject", candidate, new Set(["taken"])), { name: "AutoMovieArchetypeRefusal", archetype: "passage", axis }, axis);
});
