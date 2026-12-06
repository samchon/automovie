import { AutoMovieEngineBoneIndex } from "@automovie/engine";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { humanPlacedGirdle } from "./humanPlacedGirdle";
import { prepareHumanPlacedPitch } from "./prepareHumanPlacedPitch";

describe("prepareHumanPlacedPitch", async () => {
  const body = await humanFixtureBody("m-average");
  const pitch = prepareHumanPlacedPitch(body);
  const girdle = humanPlacedGirdle(body);
  const hips = body.rest[AutoMovieEngineBoneIndex.hips]!;
  const length: number = Math.hypot(girdle.y - hips.y, girdle.z - hips.z);

  test("pitches the trunk forward to lower the girdle, level at no rise and clamped past the trunk's length", () => {
    const rest: number = (Math.atan2(girdle.z - hips.z, girdle.y - hips.y) * 180) / Math.PI;
    assert.ok(nclose(pitch(0), 90 - rest, 1e-9));
    assert.ok(nclose(pitch(length * 2), -rest, 1e-9));
    assert.ok(pitch(0.5 * length) > pitch(0.9 * length));
  });
});
