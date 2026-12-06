import type { IAutoMoviePhysicalSimulationInput } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { releasePhysicalTrackingTarget } from "./releasePhysicalTrackingTarget";

describe("releasePhysicalTrackingTarget", () => {
  const target = (fields: object): IAutoMoviePhysicalSimulationInput.ITarget =>
    ({ body: "hero", dynamicSegments: ["arm"], strength: 0.8, jointStrength: 0.6, ...fields }) as unknown as IAutoMoviePhysicalSimulationInput.ITarget;

  test("drops root tracking and dynamic segments and takes the released joint strength", () => {
    const released = releasePhysicalTrackingTarget(target({ releasedJointStrength: 0.2 }));
    assert.equal(released.dynamicSegments, undefined);
    assert.equal(released.strength, 0);
    assert.equal(released.jointStrength, 0.2);
    assert.equal((released as unknown as { body: string }).body, "hero");
  });

  test("keeps the joint strength without a released one", () => {
    assert.equal(releasePhysicalTrackingTarget(target({})).jointStrength, 0.6);
  });

  test("leaves the authored target unchanged", () => {
    const authored = target({});
    releasePhysicalTrackingTarget(authored);
    assert.equal(authored.strength, 0.8);
  });
});
