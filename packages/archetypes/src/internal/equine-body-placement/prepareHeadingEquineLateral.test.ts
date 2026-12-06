import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHeadingEquineLateral } from "./prepareHeadingEquineLateral";

describe("prepareHeadingEquineLateral", (): void => {
  const heading = prepareHeadingEquineLateral([
    { kind: "shoulder-in", from: 1, to: 4, blend: 0.5, yaw: 30 },
    { kind: "leg-yield", from: 5, to: 9, blend: 1, yaw: -15 },
  ]);

  test("turns by each figure's full yaw while it is held", (): void => {
    assert.equal(heading(2.5), 30);
    assert.equal(heading(7), -15);
  });

  test("enters by the share of the blend and keeps straight outside the figures", (): void => {
    assert.ok(nclose(heading(5.5), -7.5, 1e-12));
    assert.equal(heading(0.5), 0);
    assert.equal(heading(4.5), 0);
    // Each figure holds strictly inside its ends.
    assert.equal(heading(1), 0);
  });
});
