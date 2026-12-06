import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { prepareHumanFootPoint } from "../dance-choreography/prepareHumanFootPoint";
import type { IHumanStandFootPlanted } from "./IHumanStandFootPlanted";
import { prepareHumanFootOffset } from "../jump/prepareHumanFootOffset";
import { preparePlaceStandFoot } from "./preparePlaceStandFoot";

describe("preparePlaceStandFoot", async () => {
  const body = await humanFixtureBody("m-average");
  const place = preparePlaceStandFoot(body, "left");

  test("keeps a placed foot as placed, toes flat, whatever the ratio", () => {
    const placement = { ankle: { x: 0.1, y: 0.08, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
    const contact = { x: 0, y: -0.07, z: 0.1 };
    const placed = place({ type: "placed", placement, contact });
    assert.deepEqual(placed(0), { ...placement, toes: 0, contact });
    assert.deepEqual(placed(1), placed(0));
  });

  test("lowers a planted foot about its pivot: its pitch, roll and toes fade with the ratio", () => {
    const pivot = { x: 0.1, y: 0, z: 0.2 };
    const foot: IHumanStandFootPlanted = { type: "planted", pivot: { socket: "ball", point: pivot }, heading: 10, pitch: -30, roll: 4, toes: 40 };
    const lower = place(foot);
    const ball = prepareHumanFootPoint(body, "left", "ball");
    for (const ratio of [0, 0.5, 1]) {
      const at = lower(ratio);
      assert.ok(nclose(at.toes, 40 * (1 - ratio), 1e-12));
      assert.ok(vclose(ball(at.toes)(at), pivot, 1e-9), String(ratio));
      assert.ok(vclose(at.contact, prepareHumanFootOffset(body, "left", "ball")(at.toes), 1e-15));
    }
  });
});
