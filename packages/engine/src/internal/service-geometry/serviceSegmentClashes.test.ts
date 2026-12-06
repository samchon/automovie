import type { IAutoMovieServiceNetwork } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { serviceSegmentClashes } from "./serviceSegmentClashes";

const run = (id: string, from: string, to: string, y: number, x0: number = 0, x1: number = 4) => ({
  id,
  from,
  to,
  radius: 0.1,
  route: [
    { x: x0, y, z: 0 },
    { x: x1, y, z: 0 },
  ],
});

void test("reports overlapping runs once each, in segment order", (): void => {
  const network = {
    nodes: [],
    segments: [run("a", "p1", "p2", 0), run("b", "p3", "p4", 0.1), run("c", "p5", "p6", 5)],
  } as unknown as IAutoMovieServiceNetwork;
  assert.deepEqual(serviceSegmentClashes(network), [{ left: "a", right: "b" }]);
});

void test("exempts runs that meet at a shared node and skips pointlike runs", (): void => {
  const network = {
    nodes: [{ id: "tee", ports: [{ id: "t1" }, { id: "t2" }] }],
    segments: [run("a", "p1", "t1", 0), run("b", "t2", "p4", 0.1), { ...run("c", "p5", "p6", 0), route: [{ x: 1, y: 0, z: 0 }] }],
  } as unknown as IAutoMovieServiceNetwork;
  assert.deepEqual(serviceSegmentClashes(network), []);
});
