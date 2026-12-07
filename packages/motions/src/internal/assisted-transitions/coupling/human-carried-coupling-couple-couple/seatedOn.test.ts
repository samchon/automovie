import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../../test/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../../test/src/support/unit";
import type { IPalmSeat } from "./IPalmSeat";
import { seatedOn } from "./seatedOn";

describe("seatedOn", () => {
  test("returns no palm seats when none are requested", async () => {
    const bearer: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    assert.deepEqual(seatedOn(bearer, [], 90), []);
  });

  test("mirrors left and right palms across X and swings the forearm-plus-half-hand arc with elbow flexion", async () => {
    const bearer: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const along: number = bearer.measure.forearm + bearer.measure.hand / 2;
    const seats = [
      { hand: "left", at: "thighFrontLeft" },
      { hand: "right", at: "upperBack" },
    ] as const;
    const hanging: IPalmSeat[] = seatedOn(bearer, seats, 0);
    const angled: IPalmSeat[] = seatedOn(bearer, seats, 60);
    const horizontal: IPalmSeat[] = seatedOn(bearer, seats, 90);

    assert.ok(hanging[0]!.point.x > 0);
    assert.ok(Math.abs(hanging[0]!.point.x + hanging[1]!.point.x) <= 1e-9);
    assert.ok(Math.abs(horizontal[0]!.point.x - hanging[0]!.point.x) <= 1e-12);
    assert.ok(Math.abs(horizontal[0]!.point.y - hanging[0]!.point.y - along) <= 1e-9);
    assert.ok(Math.abs(horizontal[0]!.point.z - hanging[0]!.point.z - along) <= 1e-9);
    assert.ok(Math.abs(angled[1]!.point.y - hanging[1]!.point.y - 0.5 * along) <= 1e-9);
    assert.ok(
      Math.abs(angled[1]!.point.z - hanging[1]!.point.z - (Math.sqrt(3) / 2) * along) <= 1e-9,
    );
  });
});
