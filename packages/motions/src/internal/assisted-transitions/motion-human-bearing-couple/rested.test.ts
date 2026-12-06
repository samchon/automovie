import type { IAutoMovieMotionHumanBearing } from "@automovie/interface";

import { captureRefusal } from "../../../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { rested } from "./rested";

describe("rested", () => {
  const place = { region: "sternum", offset: { out: 0, up: 0, forward: 0 } } as const;
  const bare: IAutoMovieMotionHumanBearing.ICoupleKey = { turn: 0, pitch: 0, legs: [0, 0, 0], clings: [null, null], holds: [null, null] };

  test("admits a key that names both resting regions", () => {
    assert.doesNotThrow(() => rested({ ...bare, rests: "seat", on: "sternum" }, "key"));
  });

  test("admits a key whose hand locks under the borne body", () => {
    assert.doesNotThrow(() =>
      rested({ ...bare, holds: [{ grips: { type: "own", region: "wristRight", at: "seat" }, place }, null] }, "key"),
    );
  });

  test("refuses a key with neither resting regions nor a locked hand", () => {
    for (const [extra, value] of [[{}, null], [{ rests: "seat" }, "seat"], [{ on: "sternum" }, null]] as const) {
      const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () => rested({ ...bare, ...extra }, "secondKey"));
      assert.ok(refusal !== null, JSON.stringify(extra));
      assert.equal(refusal.kind, "parameter");
      assert.equal(refusal.axis, "secondKey.rests");
      assert.equal(refusal.value, value);
    }
  });
});
