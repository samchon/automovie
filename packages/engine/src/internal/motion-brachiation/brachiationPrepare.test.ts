import type { IAutoMovieMotionFrameSample, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { AutoMovieEngineEllipticFunctions } from "../../math/AutoMovieEngineEllipticFunctions";
import type { AutoMovieEngineMotionBrachiation } from "../../motion/AutoMovieEngineMotionBrachiation";
import { FILM_REFINEMENT } from "../film-tolerance/FILM_REFINEMENT";
import { STANDARD_GRAVITY } from "../physical-gravity/STANDARD_GRAVITY";
import { brachiationPrepare } from "./brachiationPrepare";

describe("brachiationPrepare", () => {
  const g: number = STANDARD_GRAVITY;
  const radians: number = 30 * (Math.PI / 180);
  const reach: number = Math.sin(radians);
  const drop: number = Math.cos(radians);
  const near = (a: IAutoMovieVector3, b: IAutoMovieVector3, eps: number): boolean =>
    nclose(a.x, b.x, eps) && nclose(a.y, b.y, eps) && nclose(a.z, b.z, eps);
  const plan = (
    props: AutoMovieEngineMotionBrachiation.IProps,
  ): AutoMovieEngineMotionBrachiation.IPlan => {
    const result = brachiationPrepare(props);
    assert.ok(result.success);
    return result.value;
  };

  test("transfers at rest every half pendulum period in continuous contact", () => {
    const s: number = 2 * reach;
    const value = plan({
      holds: [{ x: 0, y: 1, z: 0 }, { x: s, y: 1, z: 0 }, { x: 2 * s, y: 1, z: 0 }],
      arm: 1,
      angle: 30,
      mode: "continuous",
    });
    const m: number = Math.sin(radians / 2) ** 2;
    const T: number = (2 * AutoMovieEngineEllipticFunctions.firstKind(1 - m)) / Math.sqrt(g);
    assert.ok(nclose(value.end, 2 * T, 1e-12));
    assert.deepEqual(value.flights, []);
    assert.deepEqual(
      value.instants.map((instant) => instant.label),
      ["grasp1", "release1", "grasp2", "release2", "grasp3"],
    );
    assert.deepEqual(value.holds.map((hold) => hold.hold), [0, 1, 2]);
    assert.equal(value.holds[2]!.end, Infinity);

    const rest: IAutoMovieMotionFrameSample = value.at(-1);
    assert.ok(near(rest.transform.position, { x: -reach, y: 1 - drop, z: 0 }, 1e-15));
    assert.deepEqual(rest.velocity, { x: 0, y: 0, z: 0 });
    assert.ok(near(value.at(T / 2).transform.position, { x: 0, y: 0, z: 0 }, 1e-9));
    assert.ok(near(value.at(T).transform.position, { x: s - reach, y: 1 - drop, z: 0 }, 1e-15));
    assert.ok(near(value.at(T - 1e-9).transform.position, { x: reach, y: 1 - drop, z: 0 }, 1e-6));
    assert.ok(near(value.at(value.end).transform.position, { x: 2 * s - reach, y: 1 - drop, z: 0 }, 1e-15));
    assert.ok(near(value.at(value.end + 1).transform.position, { x: 2 * s - reach, y: 1 - drop, z: 0 }, 1e-15));
  });

  test("flies the ballistic range D − 2L sin θ tangent to both swings", () => {
    const value = plan({
      holds: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 3 }, { x: 0, y: 0, z: 6 }],
      arm: 1,
      angle: 30,
      mode: "ricochetal",
    });
    const speed: number = Math.sqrt((g * 2) / (2 * reach * drop));
    assert.equal(value.flights.length, 2);
    const flight = value.flights[0]!;
    assert.ok(nclose(flight.end - flight.start, (2 * speed * reach) / g, 1e-12));
    const release = value.at(flight.start);
    assert.ok(near(release.transform.position, { x: 0, y: -drop, z: reach }, 1e-12));
    assert.ok(near(release.velocity, { x: 0, y: speed * reach, z: speed * drop }, 1e-12));
    // The swing's endpoint phase is bracketed to the film refinement, so the
    // swing meets release within L Δθ <= FILM_REFINEMENT in position, and within
    // L Δθ (ω²/θ' + θ') in velocity: dθ'/dθ = -ω² sin θ / θ' and the
    // tangent turns by Δθ.
    const swung = value.at(flight.start - 1e-9);
    const rate: number = Math.hypot(release.velocity.y, release.velocity.z);
    assert.ok(near(swung.transform.position, release.transform.position, FILM_REFINEMENT));
    assert.ok(near(swung.velocity, release.velocity, FILM_REFINEMENT * (g / rate + rate)));
    assert.ok(near(value.at(flight.end - 1e-9).transform.position, { x: 0, y: -drop, z: 3 - reach }, 1e-6));
    assert.ok(near(value.at(flight.end).transform.position, { x: 0, y: -drop, z: 3 - reach }, 1e-12));
  });

  test("refuses invalid holds, arm, angle, reach and continuous spacing", () => {
    const cases: [AutoMovieEngineMotionBrachiation.IProps, string, string][] = [
      [{ holds: [{ x: 0, y: 0, z: 0 }], arm: 1, angle: 30, mode: "ricochetal" }, "holds", "holds"],
      [{ holds: [{ x: 0, y: 0, z: 0 }, { x: 3, y: 0, z: 0 }], arm: 0, angle: 30, mode: "ricochetal" }, "arm", "arm"],
      [{ holds: [{ x: 0, y: 0, z: 0 }, { x: 3, y: 0, z: 0 }], arm: 1, angle: 90, mode: "ricochetal" }, "angle", "angle"],
      [{ holds: [{ x: 0, y: 0, z: 0 }, { x: 0.9, y: 0, z: 0 }], arm: 1, angle: 30, mode: "ricochetal" }, "reach", "holds[1]"],
      [{ holds: [{ x: 0, y: 0, z: 0 }, { x: 1.5, y: 0, z: 0 }], arm: 1, angle: 30, mode: "continuous" }, "mode", "holds[1]"],
      [{ holds: [{ x: 0, y: 0, z: 0 }, { x: 3, y: 0, z: 0 }, { x: 6, y: 0.1, z: 0 }], arm: 1, angle: 30, mode: "ricochetal" }, "holds", "holds[2]"],
      [{ holds: [{ x: 0, y: 0, z: 0 }, { x: 3, y: 0, z: 0 }, { x: 6.5, y: 0, z: 0 }], arm: 1, angle: 30, mode: "ricochetal" }, "holds", "holds[2]"],
    ];
    for (const [props, type, axis] of cases) {
      const result = brachiationPrepare(props);
      assert.ok(!result.success, axis);
      assert.equal(result.type, type);
      assert.equal(result.axis, axis);
    }
  });
});

const RADIUS = Math.sqrt(3) / 2;
const TRANSFER: AutoMovieEngineMotionBrachiation.IProps = {
  holds: [0, 2 * RADIUS, 4 * RADIUS].map((z) => ({ x: 4, y: 3, z })),
  arm: 1,
  angle: 60,
  mode: "continuous",
};

describe("brachiationPrepare > equal-height transfer", () => {
  test("joins the equal-height pendulum holds at a shared release and grasp", () => {
    const built = brachiationPrepare(TRANSFER);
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
    const position = { x: 4, y: 2.5, z: RADIUS };
    assert.ok(vclose(plan.at(transfer - 1e-6).transform.position, position));
    assert.ok(vclose(plan.at(transfer).transform.position, position));
    assert.ok(vclose(plan.at(transfer).velocity, { x: 0, y: 0, z: 0 }));
    assert.equal(plan.holds[2]!.end, Infinity);
    assert.ok(
      vclose(plan.at(plan.end + 1).transform.position, { ...position, z: 3 * RADIUS }),
    );
  });

  test("refuses spacing that cannot join the continuous swing", () => {
    const result = brachiationPrepare({
      ...TRANSFER,
      holds: [TRANSFER.holds[0]!, { ...TRANSFER.holds[1]!, z: 2 * RADIUS + 0.001 }],
    });
    assert.ok(!result.success);
    assert.equal(result.type, "mode");
  });
});
