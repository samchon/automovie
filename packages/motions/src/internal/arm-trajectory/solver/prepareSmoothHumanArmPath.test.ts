import { assert, test } from "../../../../../../test/src/support/unit";
import { humanMersenneTwisterCreate } from "../../../posture/internal/humanMersenneTwisterCreate";
import type { IHumanArmPathSmoothingSpace } from "./IHumanArmPathSmoothingSpace";
import { prepareHumanArmPathCallLimit } from "./prepareHumanArmPathCallLimit";
import { prepareSmoothHumanArmPath } from "./prepareSmoothHumanArmPath";

const plane: Omit<IHumanArmPathSmoothingSpace, "checkMotion"> = {
  distance: (a, b) => Math.hypot(b[0]! - a[0]!, b[1]! - a[1]!),
  interpolate: (a, b) => (u) => [
    a[0]! + u * (b[0]! - a[0]!),
    a[1]! + u * (b[1]! - a[1]!),
  ],
};

test("shortens an open detour and retains the corner above an obstruction", () => {
  const path = [[0, 0], [1, 1], [2, 0]];
  const firstPass = prepareHumanArmPathCallLimit(1);
  const seed = humanMersenneTwisterCreate(17);
  const open = prepareSmoothHumanArmPath(
    { ...plane, checkMotion: () => true },
    firstPass,
  );
  const guarded = prepareSmoothHumanArmPath(
    {
      ...plane,
      checkMotion: (a, b) => {
        const from = a[0]!;
        const to = b[0]!;
        if (Math.min(from, to) >= 1 || Math.max(from, to) <= 1) return true;
        const crossing = (1 - from) / (to - from);
        return a[1]! + crossing * (b[1]! - a[1]!) >= 0.75;
      },
    },
    firstPass,
  );

  assert.deepEqual(open(path, seed, 0), [[0, 0], [2, 0]]);
  assert.deepEqual(guarded(path, seed, 0), [[0, 0], [1, 1], [2, 0]]);
  assert.deepEqual(path, [[0, 0], [1, 1], [2, 0]]);
});

test("leaves the path untouched when its preceding work used the call allowance", () => {
  const path = [[0, 0], [1, 1], [2, 0]];
  const fired = prepareHumanArmPathCallLimit(1);
  const read = prepareSmoothHumanArmPath(
    {
      ...plane,
      checkMotion: () => assert.fail("a stopped smoother must not test a shortcut"),
    },
    fired,
  );

  assert.equal(fired(1), false);
  assert.equal(fired(2), true);
  const result = read(path, humanMersenneTwisterCreate(17), 1);
  assert.deepEqual(result, path);
  assert.notEqual(result, path);
  assert.notEqual(result[0], path[0]);
});
