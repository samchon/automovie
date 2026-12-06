import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanBalanceReadingHeading } from "./prepareHumanBalanceReadingHeading";

test("turns the body's forward +Z about the vertical by the yaw, degrees", (): void => {
  const heading = prepareHumanBalanceReadingHeading();
  for (const yaw of [0, 30, 90, 180, -135, 400]) {
    const way = heading(yaw);
    const turn: number = (yaw * Math.PI) / 180;
    assert.ok(Math.abs(way.x - Math.sin(turn)) < 1e-12, `${yaw}° x`);
    assert.ok(Math.abs(way.y) < 1e-12, `${yaw}° y`);
    assert.ok(Math.abs(way.z - Math.cos(turn)) < 1e-12, `${yaw}° z`);
  }
});
