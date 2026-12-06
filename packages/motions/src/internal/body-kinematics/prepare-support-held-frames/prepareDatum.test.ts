import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieResolvedBones } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareDatum } from "./prepareDatum";

const quarter = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };
const bones = (): IAutoMovieResolvedBones => {
  const out = [] as unknown as { worldPosition: unknown; worldRotation: unknown }[];
  out[AutoMovieEngineBoneIndex.leftHand] = { worldPosition: { x: 1, y: 2, z: 3 }, worldRotation: quarter };
  return out as unknown as IAutoMovieResolvedBones;
};

test("reads the bone's own position as a copy when the target names no point", () => {
  const read = bones();
  const datum = prepareDatum({ bone: "leftHand" } as never);
  const at = datum.world(read);
  assert.equal(datum.bone, "leftHand");
  assert.deepEqual(at, { x: 1, y: 2, z: 3 });
  assert.notEqual(at, (read[AutoMovieEngineBoneIndex.leftHand] as unknown as { worldPosition: unknown }).worldPosition);
});

test("carries a local point by the bone's rotation and position", () => {
  const at = prepareDatum({ bone: "leftHand", point: { x: 0, y: 0, z: 1 } } as never).world(bones());
  assert.ok(Math.abs(at.x - 2) < 1e-15 && Math.abs(at.y - 2) < 1e-15 && Math.abs(at.z - 3) < 1e-15);
});
