import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { meetingBearingNormal } from "./meetingBearingNormal";

describe("meetingBearingNormal", () => {
  const position = { x: 4, y: -1, z: 2 };

  test("is the frame's +Y, independent of its position", () => {
    const n = meetingBearingNormal({ position, rotation: { x: 0, y: 0, z: 0, w: 1 } });
    assert.ok(nclose(n.x, 0, 1e-15) && nclose(n.y, 1, 1e-15) && nclose(n.z, 0, 1e-15));
  });

  test("turns with the frame: a quarter turn about +X carries +Y to +Z, about +Z to -X", () => {
    const h: number = Math.SQRT1_2;
    const aboutX = meetingBearingNormal({ position, rotation: { x: h, y: 0, z: 0, w: h } });
    assert.ok(nclose(aboutX.x, 0, 1e-12) && nclose(aboutX.y, 0, 1e-12) && nclose(aboutX.z, 1, 1e-12));
    const aboutZ = meetingBearingNormal({ position, rotation: { x: 0, y: 0, z: h, w: h } });
    assert.ok(nclose(aboutZ.x, -1, 1e-12) && nclose(aboutZ.y, 0, 1e-12) && nclose(aboutZ.z, 0, 1e-12));
  });
});
