import type { IAutoMovieStagingMeetingLaw, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { activeAt } from "../frame-moving/activeAt";
import { atMoment } from "../test/trial/atMoment";
import { meetAt } from "../test/trial/meetAt";
import { onBody } from "../test/trial/onBody";
import { playBlow } from "../test/trial/playBlow";
import { spanOf } from "../test/trial/spanOf";
import { blowsAt } from "./blowsAt";

/** The bodies that part again behind their impact at a second. The hand is brought to the block at 1. */
const blows = (second: number, law: IAutoMovieStagingMeetingLaw, more: readonly IAutoMovieStagingStatement[] = []): ReturnType<typeof blowsAt> =>
  playBlow({ law, more }, (timed) => blowsAt(timed, Array.from(activeAt(timed.staging, timed.schedule.seconds, second)), second));

describe("The impacts that no relation brings about", (): void => {
  test("are those of a law that lets two bodies touch, at their second alone", (): void => {
    assert.deepEqual(blows(1, { type: "solid" }), [[0, 1]]);
    assert.deepEqual(blows(1.5, { type: "solid" }), []);
    assert.deepEqual(blows(1, { type: "pass" }), []);
  });

  test("are none where a relation takes the two bodies together", (): void => {
    assert.deepEqual(blows(1, { type: "solid" }, [
      meetAt("bears", spanOf(atMoment("hit"), atMoment("lands")), onBody("hand", "middle"), onBody("block", "middle"), {}),
    ]), []);
  });
});
