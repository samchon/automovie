import type { IAutoMovieHumanForceSite } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { prepareSite } from "./prepareSite";

describe("prepareSite", () => {
  test("reads a bare region name as a region site", () => {
    assert.deepEqual(prepareSite("mouth"), { type: "region", region: "mouth" });
  });

  test("tags an untagged bone point, keeping its bone and point", () => {
    const point = { x: 0, y: 0.1, z: 0.02 };
    assert.deepEqual(prepareSite({ bone: "chest", point }), { type: "bone", bone: "chest", point });
  });

  test("keeps a tagged site as given", () => {
    const tagged: IAutoMovieHumanForceSite = { type: "bone", bone: "head", point: { x: 0, y: 0, z: 0 } };
    assert.equal(prepareSite(tagged), tagged);
  });
});
