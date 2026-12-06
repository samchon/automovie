import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareHumanStanceFeet } from "./prepareHumanStanceFeet";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("prepareHumanStanceFeet", () => {
  test("places lead and rear ankles symmetrically around centre along the line at hip width and ankle height", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const read = prepareHumanStanceFeet(body, "left");
    const centre = { x: 2, y: 0, z: -1 };
    const placed = read(0, centre);
    const half: number = 1.2 * body.measure.shoulderHalfWidth;
    const hip: number = body.measure.hipHalfWidth;
    const ankleY: number = body.measure.ankleHeight;

    // Facing +Z (yaw = 0): left is +X and lead (+Z), right is -X and rear (-Z).
    assert.ok(vclose(placed.left.ankle, { x: 2 + hip, y: ankleY, z: -1 + half }, 1e-12));
    assert.ok(vclose(placed.right.ankle, { x: 2 - hip, y: ankleY, z: -1 - half }, 1e-12));

    // Midpoint of both ankles horizontally equals centre, regardless of heading.
    const turned = read(90, centre);
    assert.ok(nclose(0.5 * (turned.left.ankle.x + turned.right.ankle.x), centre.x, 1e-12));
    assert.ok(nclose(0.5 * (turned.left.ankle.z + turned.right.ankle.z), centre.z, 1e-12));
    // At yaw = 90 deg (+Z turns to +X), lead foot sits ahead along +X.
    assert.ok(turned.left.ankle.x > turned.right.ankle.x);
  });
});
