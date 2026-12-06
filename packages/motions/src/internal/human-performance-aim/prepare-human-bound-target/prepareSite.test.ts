import type { IAutoMovieMotionFrameTargetSite } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareSite } from "./prepareSite";

describe("prepareSite", () => {
  test("reads the same site at every call", () => {
    const site: IAutoMovieMotionFrameTargetSite = { type: "site", entity: "door", site: "handle" };
    const read: ReturnType<typeof prepareSite> = prepareSite(site);
    assert.equal(read(), site);
    assert.equal(read(), site);
  });
});
