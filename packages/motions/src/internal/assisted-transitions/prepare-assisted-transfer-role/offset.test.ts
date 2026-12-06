import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { IDENTITY } from "../../reference-frames/IDENTITY";
import { offset } from "./offset";

describe("offset", () => {
  test("offsets a site by a position in its own frame, unturned", () => {
    const site = { type: "site" as const, entity: "bed", site: "edge" };
    const position = { x: 0, y: 0.45, z: 0.2 };
    assert.deepEqual(offset(site, position), {
      type: "offset",
      of: site,
      transform: { position, rotation: IDENTITY },
    });
  });
});
