import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { planDeliveryInput } from "./planDeliveryInput";

describe("planDeliveryInput", () => {
  test("places demuxer options before the input and keeps the path one argument", () => {
    const plan: string[] = planDeliveryInput("-odd name %05d.png", ["-framerate", "24"]);
    const input: number = plan.indexOf("-i");
    assert.equal(plan[input + 1], "-odd name %05d.png");
    assert.equal(plan.length, input + 2);
    assert.ok(plan.indexOf("-framerate") < input);
    assert.equal(plan[plan.indexOf("-framerate") + 1], "24");
  });

  test("fails on the first decoding error, keeps input timestamps and reads no stdin", () => {
    const plan: string[] = planDeliveryInput("film.mp4");
    for (const flag of ["-xerror", "-copyts", "-nostdin"])
      assert.ok(plan.indexOf(flag) >= 0 && plan.indexOf(flag) < plan.indexOf("-i"), flag);
    assert.deepEqual(plan.slice(-2), ["-i", "film.mp4"]);
  });
});
