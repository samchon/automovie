import { assert, test } from "../../../../../test/src/support/unit";
import type { WheelPlantWindow } from "./WheelPlantWindow";
import { prepareGymnasticsWheelPlantWindow } from "./prepareGymnasticsWheelPlantWindow";

test("uses the shortened final interval and reuses prepared contact pairs", () => {
  const solved: number[] = [];
  const prepare = prepareGymnasticsWheelPlantWindow(0.2, 1, 0.3, (t) => {
    solved.push(t);
    return t;
  });
  const read: WheelPlantWindow<readonly [number, number]> = prepare<
    readonly [number, number]
  >((a, b) => [a, b]);
  assert.deepEqual(solved, [0.2, 0.5, 0.8, 1]);
  assert.deepEqual(read(2), [[1, 1], 0]);
  assert.deepEqual(read(0.5), [[0.5, 0.5], 0]);
  assert.deepEqual(read(-1), [[0.2, 0.2], 0]);
  const [pair, share] = read(0.95);
  assert.deepEqual(pair, [0.8, 1]);
  assert.ok(Math.abs(share - 0.75) < 1e-12);
  assert.equal(read(0.95)[0], pair);
  assert.deepEqual(solved, [0.2, 0.5, 0.8, 1]);
});

test("solves a single contact when the open and close coincide", () => {
  const solved: number[] = [];
  const prepare = prepareGymnasticsWheelPlantWindow(2, 2, 0.1, (t) => {
    solved.push(t);
    return t;
  });
  const read: WheelPlantWindow<readonly [number, number]> = prepare<
    readonly [number, number]
  >((a, b) => [a, b]);
  for (const time of [3, 2, 1]) assert.deepEqual(read(time), [[2, 2], 0]);
  assert.deepEqual(solved, [2]);
});
