import type { IAutoMovieMotionHumanAuditTangleModel, IAutoMovieMotionHumanColliders } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareCentre } from "./prepareCentre";

test("rotates the part's local centre by the placement and adds its position", () => {
  const part = { centre: { x: 1, y: 0, z: 0 } } as unknown as IAutoMovieMotionHumanAuditTangleModel.IPart;
  const quarter = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };
  const placed = { pose: { position: { x: 0, y: 2, z: 0 }, rotation: quarter } } as unknown as IAutoMovieMotionHumanColliders.IPlaced;
  const c = prepareCentre(part)(placed);
  assert.ok(Math.abs(c.x) < 1e-15 && Math.abs(c.y - 2) < 1e-15 && Math.abs(c.z + 1) < 1e-15);
});
