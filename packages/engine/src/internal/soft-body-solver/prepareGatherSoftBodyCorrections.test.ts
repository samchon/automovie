import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareGatherSoftBodyCorrections } from "./prepareGatherSoftBodyCorrections";

/** A 2 x 1 strip whose one structural edge rests at one metre. */
function strip(): Parameters<typeof prepareGatherSoftBodyCorrections>[0] {
  const restLength: Float64Array = new Float64Array(24).fill(-1);
  restLength[1] = 1;
  restLength[12] = 1;
  return {
    columns: 2,
    rows: 1,
    valence: Int32Array.from([1, 1]),
    restLength,
    stiffness: [1, 1, 1],
  };
}

test("corrects each end of a stretched edge by its mass share", () => {
  const gather = prepareGatherSoftBodyCorrections(strip());
  assert.deepEqual(
    Array.from(
      gather({
        predicted: Float64Array.from([0, 0, 0, 2, 0, 0]),
        inverseMass: Float64Array.from([1, 1]),
      }),
    ),
    [0.5, 0, 0, -0.5, 0, 0],
  );
});

test("moves only the free end when the other is held", () => {
  const gather = prepareGatherSoftBodyCorrections(strip());
  assert.deepEqual(
    Array.from(
      gather({
        predicted: Float64Array.from([0, 0, 0, 0, -3, 0]),
        inverseMass: Float64Array.from([0, 1]),
      }),
    ),
    [0, 0, 0, 0, 2, 0],
  );
});

test("scales a correction by the family's stiffness", () => {
  const props = { ...strip(), stiffness: [0.5, 1, 1] };
  const gather = prepareGatherSoftBodyCorrections(props);
  assert.deepEqual(
    Array.from(
      gather({
        predicted: Float64Array.from([0, 0, 0, 0, 0, 3]),
        inverseMass: Float64Array.from([1, 1]),
      }),
    ),
    [0, 0, 0.5, 0, 0, -0.5],
  );
});
