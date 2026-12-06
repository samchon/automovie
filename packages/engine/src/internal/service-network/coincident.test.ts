import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { ENDPOINT_EPSILON } from "./ENDPOINT_EPSILON";
import { coincident } from "./coincident";

const sink = () => { const pushed: unknown[][] = []; return { pushed, out: { push: (...args: unknown[]): void => void pushed.push(args) } }; };

test("an end within the endpoint epsilon of its port passes", () => {
  const { pushed, out } = sink();
  coincident({ x: ENDPOINT_EPSILON, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, "p", "port", out);
  assert.deepEqual(pushed, []);
});

test("a far end is refused with its 3-4-12 gap", () => {
  const { pushed, out } = sink();
  const point = { x: 3, y: 4, z: 12 };
  coincident(point, { x: 0, y: 0, z: 0 }, "p", "port", out);
  assert.deepEqual(pushed, [
    ["range", "p", 'a run must start and end on the ports it joins, but this end stood 13 m from port "port"', point, 13],
  ]);
});
