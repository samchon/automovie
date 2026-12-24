import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanJointFollow } from "./IHumanJointFollow";
import { settleHumanFollows } from "./settleHumanFollows";

const follow: IHumanJointFollow = {
  bone: "leftShoulder", axis: "abduction", of: "leftUpperArm", toward: "leftLowerArm",
  from: { x: 0, y: -1, z: 0 }, after: 30, share: 0.5, ease: 20,
};

test("a girdle turns no further below the raise in which the body was measured", (): void => {
  const settled = (end: IAutoMovieVector3): readonly number[] =>
    settleHumanFollows([follow], (bone) => ({ leftUpperArm: { x: 0.2, y: 1.4, z: 0 }, leftLowerArm: end })[bone])
      .map(({ after }) => after);
  // An arm along the side is raised by 90 degrees, one half way down by 45, and one that hangs by none.
  for (const [end, after] of [
    [{ x: 0.5, y: 1.4, z: 0 }, 90], [{ x: 0.5, y: 1.1, z: 0 }, 45], [{ x: 0.2, y: 1.1, z: 0 }, 30],
  ] as const) {
    const [found, ...rest] = settled(end);
    assert.ok(rest.length === 0 && Math.abs(found! - after) < 1e-9, `${found} is not ${after}`);
  }
});

test("a body without the end of the limb has no such follow", (): void => {
  assert.deepEqual(settleHumanFollows([follow], (bone) => bone === "leftUpperArm" ? { x: 0, y: 0, z: 0 } : undefined), []);
});
