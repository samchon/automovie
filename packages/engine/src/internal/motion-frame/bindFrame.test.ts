import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { bindFrame } from "./bindFrame";
import type { IFrameBinding } from "./IFrameBinding";

const frame: IAutoMovieRigidTransform = { position: { x: 1, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };

describe("bindFrame", () => {
  test("evaluates a still composition once at time zero for a sampled or fixed read", () => {
    for (const mode of ["sample", "fixed"] as const) {
      const times: number[] = [];
      const binding = bindFrame<unknown>(true, mode, (t) => (times.push(t), frame), () => null, () => ({ at: () => frame }));
      assert.equal(binding.at(3), frame);
      assert.equal(binding.at(7), frame);
      assert.deepEqual(times, [0]);
      assert.equal(binding.rate, undefined);
      assert.equal(binding.neighbor, undefined);
    }
  });

  test("keeps a live reader and offers the neighbour binder only to a centred read", () => {
    const at = (): IAutoMovieRigidTransform => frame;
    const rate = (): null => null;
    const neighbor = (): IFrameBinding<unknown> => ({ at });
    const centred = bindFrame<unknown>(false, "center", at, rate, neighbor);
    assert.equal(centred.at, at);
    assert.equal(centred.rate, rate);
    assert.equal(centred.neighbor, neighbor);
    assert.equal(bindFrame<unknown>(true, "transform", at, rate, neighbor).neighbor, undefined);
  });

  test("defers a still composition's refusal to the read", () => {
    const binding = bindFrame<unknown>(true, "fixed", () => {
      throw new RangeError("apart");
    }, undefined, () => ({ at: () => frame }));
    assert.throws(() => binding.at(0), /apart/);
  });
});
