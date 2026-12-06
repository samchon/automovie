import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { bindRigidCarrier } from "./bindRigidCarrier";

const AT: IAutoMovieRigidTransform = { position: { x: 1, y: 2, z: 3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };

describe("bindRigidCarrier", () => {
  test("wraps the motion and records a frozen sample with copied holds", () => {
    const model = {};
    const hold = { start: 0, end: 1, contains: (t: number): boolean => t >= 0 && t <= 1 };
    const point = () => () => ({ translation: AT.position, rotation: AT.rotation, scale: { x: 1, y: 1, z: 1 } });
    const binding = bindRigidCarrier(model, () => AT, point, [hold]);
    assert.equal(binding.motion(0.5), AT);
    assert.equal(binding.point, point);
    const sample = binding.motion.sample!;
    assert.equal(sample.model, model);
    assert.ok(Object.isFrozen(sample) && Object.isFrozen(sample.holds) && Object.isFrozen(sample.holds[0]));
    assert.notEqual(sample.holds[0], hold);
    assert.equal(sample.holds[0]!.end, 1);
    assert.equal(sample.playback, undefined);
  });
});
