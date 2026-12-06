import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEnginePhysicalProp } from "../../physics/AutoMovieEnginePhysicalProp";
import { preparePhysicalPropSpinDown } from "./preparePhysicalPropSpinDown";

describe("preparePhysicalPropSpinDown", () => {
  /**
   * Pins the Euler disc’s precession law, support loss and stationary endpoint.
   *
   * Scenarios:
   * 1. A disc follows Moffatt’s tilt and rate exponents at shuffled film seconds.
   * 2. The rim stays on the table and precession stops when the disc goes flat.
   * 3. A disc in inviscid air retains its precession rate indefinitely.
   * 4. An off-plane spin point and an edge-on initial tilt are refused.
   */
  it("keeps the disk on its surface while it spins down and settles", (): void => {
    const props: AutoMovieEnginePhysicalProp.ISpinDown = {
      radius: 0.05,
      thickness: 0.002,
      mass: 0.025,
      viscosity: 1.81e-5,
      tilt: 6,
      point: { x: 2, y: 0.7, z: -1 },
      surface: {
        point: { x: 0, y: 0.7, z: 0 },
        normal: { x: 0, y: 4, z: 0 },
        friction: 0.4,
        resistance: 0,
      },
      start: 7,
    };
    const result: ReturnType<typeof preparePhysicalPropSpinDown> =
      preparePhysicalPropSpinDown(props);
    if (!result.success) throw new Error(result.fix);
    const plan: AutoMovieEnginePhysicalProp.ISpinDownPlan = result.value;
    const alpha: number = Math.PI / 30;
    const timeScale: number = 0.025 / (1.81e-5 * 0.05);
    const collapse: number = alpha ** 3 * timeScale / (2 * Math.PI);
    const cutoff: number = (0.1 / (9 * 9.80665)) ** 0.6 * (2 * Math.PI / timeScale) ** 0.2;
    assert(nclose(plan.flat, 7 + collapse - cutoff, 1e-9), "loss of rim support");
    assert(plan.instants.length === 1 &&
      plan.instants[0]?.label === "flat" && plan.instants[0]?.time === plan.flat, "flat instant");
    const originRate: number = Math.sqrt(4 * 9.80665 / (0.05 * alpha)) / (2 * Math.PI);
    for (const fraction of [0.75, 0, 0.5, 0.75]) {
      const clock: number = 7 + collapse * fraction;
      const angle: number = alpha * (1 - fraction) ** (1 / 3);
      const frame: ReturnType<typeof plan.at> = plan.at(clock);
      const q = frame.transform.rotation;
      assert(nclose(plan.rate(clock), originRate / (1 - fraction) ** (1 / 6), 1e-9), "precession in hertz");
      assert(nclose(1 - 2 * (q.x ** 2 + q.z ** 2), Math.cos(angle), 1e-9), "face tilt");
      assert(nclose(
          frame.transform.position.y,
          0.7 + 0.05 * Math.sin(angle) + 0.001 * Math.cos(angle),
          1e-9,
        ), "rim contacts the table");
    }
    assert(nclose(plan.at(plan.flat + 1).transform.position.y, 0.701, 1e-9) &&
      nclose(plan.at(plan.flat).angularVelocity.y, 0, 1e-9) && plan.rate(plan.flat) === 0, "flat hold");
    const inviscid: ReturnType<typeof preparePhysicalPropSpinDown> =
      preparePhysicalPropSpinDown({ ...props, viscosity: 0 });
    if (!inviscid.success) throw new Error(inviscid.fix);
    assert(inviscid.value.flat === Infinity &&
        inviscid.value.instants.length === 0 &&
        nclose(inviscid.value.rate(7 + 100 * collapse), originRate, 1e-9), "steady precession without air dissipation");
    const point: ReturnType<typeof preparePhysicalPropSpinDown> =
      preparePhysicalPropSpinDown({
        ...props,
        point: { ...props.point, y: 0.70101 },
      });
    assert(!point.success && point.type === "apart" && point.axis === "point", "off-plane point");
    const edge: ReturnType<typeof preparePhysicalPropSpinDown> =
      preparePhysicalPropSpinDown({ ...props, tilt: 90 });
    assert(!edge.success && edge.type === "tilt" && edge.axis === "tilt", "edge-on tilt");
  });
});
