import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareProjectSoftCordSelfContact } from "./prepareProjectSoftCordSelfContact";

/**
 * A four-particle cord whose segment 0 runs along x at z = 0 and whose segment
 * 2 runs along y at height `z`; segment 1 joins them.
 */
function crossing(z: number): {
  position: Float64Array;
  predicted: Float64Array;
  inverseMass: Float64Array;
} {
  const points: number[] = [-1, 0, 0, 1, 0, 0, 0, -1, z, 0, 1, z];
  return {
    position: Float64Array.from(points),
    predicted: Float64Array.from(points),
    inverseMass: Float64Array.from([1, 1, 1, 1]),
  };
}

test("projects two crossing nonadjacent segments apart to two radii", () => {
  // The closest points are both midpoints, s = t = 1 / 2, 0.1 m apart, so C =
  // 0.1 - 2 * 0.1 = -0.1 and n = (0, 0, -1). Each gradient is n / 2 in size, so
  // lambda = 0.1 / (4 / 4) and each particle moves 0.05 along -n or +n.
  const moment = crossing(0.1);
  const contacts: number = prepareProjectSoftCordSelfContact({
    count: 4,
    radius: 0.1,
    friction: 0,
  })(moment);
  assert.equal(contacts, 1);
  const z: number[] = [2, 5, 8, 11].map((at: number): number => moment.predicted[at]!);
  for (const [at, expected] of [-0.05, -0.05, 0.15, 0.15].entries())
    assert.ok(nclose(z[at]!, expected, 1e-15), `z[${at}] = ${z[at]}`);
  // Only the normal moves: the x and y coordinates are untouched.
  for (const at of [0, 1, 3, 4, 6, 7, 9, 10])
    assert.equal(moment.predicted[at], moment.position[at]);
});

test("leaves segments farther apart than two radii", () => {
  const moment = crossing(0.3);
  assert.equal(
    prepareProjectSoftCordSelfContact({ count: 4, radius: 0.1, friction: 0 })(
      moment,
    ),
    0,
  );
  assert.deepEqual(Array.from(moment.predicted), Array.from(moment.position));
});

test("keeps no cell of an earlier pass when one projector serves interleaved runs", () => {
  // A reused grid would list the 0.1 m crossing's segment 2 in a cell the
  // 0.3 m or translated pass never filled; each pass must match its own
  // closed form whatever pass ran before it.
  const project = prepareProjectSoftCordSelfContact({ count: 4, radius: 0.1, friction: 0 });
  for (const [z, shift, contacts] of [
    [0.1, 0, 1],
    [0.3, 0, 0],
    [0.1, 1000, 1],
    [0.3, -1000, 0],
    [0.1, 0, 1],
  ] as const) {
    const moment = crossing(z);
    for (let at: number = 0; at < 12; at += 3) {
      moment.position[at] += shift;
      moment.predicted[at] += shift;
    }
    assert.equal(project(moment), contacts, `z ${z} shift ${shift}`);
    // An active pass moves each end 0.05 m along z; an idle one moves none.
    const heights: number[] =
      contacts === 1 ? [-0.05, -0.05, 0.15, 0.15] : [0, 0, z, z];
    for (const [at, expected] of heights.entries())
      assert.ok(nclose(moment.predicted[2 + 3 * at]!, expected, 1e-15), `z ${z} shift ${shift} at ${at}`);
  }
});

test("tests no pair on a cord of fewer than three segments", () => {
  // Three particles have only adjacent segments, however close.
  const moment = {
    position: Float64Array.from([0, 0, 0, 1, 0, 0, 0, 0, 0.01]),
    predicted: Float64Array.from([0, 0, 0, 1, 0, 0, 0, 0, 0.01]),
    inverseMass: Float64Array.from([1, 1, 1]),
  };
  assert.equal(
    prepareProjectSoftCordSelfContact({ count: 3, radius: 0.1, friction: 0 })(
      moment,
    ),
    0,
  );
  assert.deepEqual(
    Array.from(moment.predicted),
    [0, 0, 0, 1, 0, 0, 0, 0, 0.01],
  );
});
