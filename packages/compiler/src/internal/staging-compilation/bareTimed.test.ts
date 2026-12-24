import type { IAutoMovieResolvedFrameFixed } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { TRIAL_LOCATION } from "../test/trial/TRIAL_LOCATION";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { atMoment } from "../test/trial/atMoment";
import { createDrive } from "../test/trial/createDrive";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import type { IFoundTouch } from "./IFoundTouch";
import { addressKey } from "./addressKey";
import { appendTouches } from "./appendTouches";
import { bareTimed } from "./bareTimed";
import { momentKeys } from "./momentKeys";

const frameOf = (body: number): IAutoMovieResolvedFrameFixed => ({ type: "fixed", body, link: 0, site: -1, transform: TRIAL_ORIGIN });

describe("A staging without what its touches have added", (): void => {
  test("it is the one that was declared, with the same numbers and seconds", (): void => {
    const drive = createDrive([
      { type: "meeting", id: "meets", location: TRIAL_LOCATION, during: spanOf(atMoment("begin")), a: { bodies: ["cart"] }, b: { bodies: ["box"] }, law: { type: "stick" } },
    ]);
    withTimed(drive, (timed) => {
      const { staging, schedule } = timed;
      const meeting: string = addressKey(staging.statements[4]!.address);
      const [first, last]: readonly [IFoundTouch, IFoundTouch] = [
        // This one begins at a declared moment and adds only its end.
        { meeting, moment: momentKeys(staging)[1]!, second: 2, until: 3, a: frameOf(0), b: frameOf(2) },
        { meeting, moment: null, second: 3.5, until: null, a: frameOf(0), b: frameOf(2) },
      ];
      for (const [found, added] of [[[first], [3]], [[last], [3.5]], [[first, last], [3, 3.5]]] as const) {
        const laid = appendTouches(staging, found);
        assert.deepEqual(laid.seconds, added);
        assert.equal(laid.staging.statements.length, staging.statements.length + found.length);
        const seconds: Float64Array = Float64Array.of(...schedule.seconds, ...laid.seconds);
        const bare = bareTimed({ ...timed, staging: laid.staging, touches: laid.touches, schedule: { ...schedule, seconds } });
        assert.deepEqual(bare.staging, staging);
        assert.deepEqual(bare.schedule.seconds, schedule.seconds);
        assert.deepEqual(bare.touches, []);
      }
    });
  });

  test("a push adds nothing, so everything stays the same object", (): void => {
    withTimed(createDrive([]), (timed) => {
      const bare = bareTimed({ ...timed, touches: [{ meeting: 0, relation: -1, second: 1, a: frameOf(0), b: frameOf(2) }] });
      assert.equal(bare.staging, timed.staging);
      assert.equal(bare.schedule, timed.schedule);
      assert.deepEqual(bare.touches, []);
    });
  });
});
