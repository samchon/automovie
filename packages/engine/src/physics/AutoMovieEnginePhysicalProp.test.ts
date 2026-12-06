import { preparePhysicalPropSpinDown } from "../internal/physical-prop/preparePhysicalPropSpinDown";
import { assert, describe, it } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEnginePhysicalProp } from "./AutoMovieEnginePhysicalProp";

describe("AutoMovieEnginePhysicalProp.spinDown", () => {
  it("delegates the plan and refusals to the prepared spin-down", (): void => {
    const props: AutoMovieEnginePhysicalProp.ISpinDown = {
      radius: 0.05,
      thickness: 0.002,
      mass: 0.025,
      viscosity: 1.81e-5,
      tilt: 6,
      point: { x: 2, y: 0.7, z: -1 },
      surface: {
        point: { x: 0, y: 0.7, z: 0 },
        normal: { x: 0, y: 1, z: 0 },
        friction: 0.4,
        resistance: 0,
      },
      start: 7,
    };
    const facade = AutoMovieEnginePhysicalProp.spinDown(props);
    const owner = preparePhysicalPropSpinDown(props);
    if (!facade.success || !owner.success) throw new Error("the disc should spin down");
    assert.equal(facade.value.flat, owner.value.flat);
    assert.equal(facade.value.rate(7.5), owner.value.rate(7.5));
    const refused = AutoMovieEnginePhysicalProp.spinDown({
      ...props,
      point: { ...props.point, y: 0.70101 },
    });
    assert.ok(!refused.success);
    assert.equal(refused.type, "apart");
    assert.equal(refused.axis, "point");
  });
});
