import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineMotionBrachiation as Brachiation } from "../index";

const radius = Math.sqrt(3) / 2;
const input: Brachiation.IProps = {
  holds: [0, 2 * radius, 4 * radius].map((z) => ({ x: 4, y: 3, z })),
  arm: 1,
  angle: 60,
  mode: "continuous",
};

describe("AutoMovieEngineMotionBrachiation.prepare", () => {
  test("joins the equal-height pendulum holds at a shared release and grasp", () => {
    const built = Brachiation.prepare(input);
    assert.ok(built.success);
    const plan = built.value;
    const transfer = plan.holds[0]!.end;
    // The half-period uses K(sin(30 degrees)), the DLMF 19.2 elliptic integral.
    const halfPeriod = (2 * 1.685750354812596) / Math.sqrt(9.80665);
    assert.ok(nclose(transfer, halfPeriod, 5e-4));
    assert.equal(plan.flights.length, 0);
    assert.equal(plan.holds[1]!.start, transfer);
    assert.deepEqual(
      plan.instants.slice(1, 3).map(({ time, label }) => [time, label]),
      [[transfer, "release1"], [transfer, "grasp2"]],
    );
    const position = { x: 4, y: 2.5, z: radius };
    assert.ok(vclose(plan.at(transfer - 1e-6).transform.position, position));
    assert.ok(vclose(plan.at(transfer).transform.position, position));
    assert.ok(vclose(plan.at(transfer).velocity, { x: 0, y: 0, z: 0 }));
    assert.equal(plan.holds[2]!.end, Infinity);
    assert.ok(
      vclose(plan.at(plan.end + 1).transform.position, { ...position, z: 3 * radius }),
    );
  });

  test("refuses spacing that cannot join the continuous swing", () => {
    const result = Brachiation.prepare({
      ...input,
      holds: [input.holds[0]!, { ...input.holds[1]!, z: 2 * radius + 0.001 }],
    });
    assert.ok(!result.success);
    assert.equal(result.type, "mode");
  });
});
