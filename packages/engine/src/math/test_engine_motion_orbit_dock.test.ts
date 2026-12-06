import {
  AutoMovieEngineMotionOrbit,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type { IAutoMovieMotionFrameSample } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Pins the rotating-frame coast and straight approach at their public join.
 *
 * Scenarios:
 * 1. A quarter-orbit coast reaches a stationary corridor entry by a
 *    cross-track oscillation.
 * 2. The chaser closes down the port axis and contacts at 1 m/s.
 * 3. A singular half-orbit coast and a reversing cubic are refused.
 * 4. A zero-rate coast can pass the port before corridor entry. The caller
 *    owns the clearance check for that leg.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Observes the public docking plan on both legs and at their shared boundary.
 * @evidence contracts/development/testing.md#independent-expectations A cross-track displacement oscillates as 4 cos(nt). A zero-rate handoff and prescribed closing rate determine the corridor's midpoint.
 * @evidence contracts/development/common.md#meaningful-documentation Names the orbital mode, contact rate and infeasible transfers.
 */
export function test_engine_motion_orbit_dock(): void {
  const props: AutoMovieEngineMotionOrbit.IDocking = {
    rate: Math.PI / 4,
    from: { position: { x: 4, y: 0, z: 2 }, velocity: { x: 7, y: 0, z: 0 } },
    port: { x: 0, y: 0, z: 0 },
    axis: { x: 0, y: 0, z: 1 },
    corridor: 2,
    contact: 1,
    start: 10,
    corridorTime: 12,
    end: 14,
  };
  const result: ReturnType<typeof AutoMovieEngineMotionOrbit.dock> =
    AutoMovieEngineMotionOrbit.dock(props);
  if (result.success === false)
    throw new Error(`Docking refused on ${result.axis}`);
  const coast: IAutoMovieMotionFrameSample = result.value.at(11);
  TestValidator.predicate(
    "cross-track position",
    vclose(coast.transform.position, { x: 2 * Math.SQRT2, y: 0, z: 2 }, 1e-12),
  );
  TestValidator.predicate(
    "cross-track velocity",
    vclose(coast.velocity, { x: -Math.PI / Math.SQRT2, y: 0, z: 0 }, 1e-12),
  );
  TestValidator.predicate(
    "entry position",
    vclose(result.value.at(12).transform.position, { x: 0, y: 0, z: 2 }, 1e-12),
  );
  TestValidator.predicate(
    "zero entry rate",
    nclose(result.value.at(12).velocity.z, 0, 1e-12),
  );
  const approach: IAutoMovieMotionFrameSample = result.value.at(13);
  TestValidator.predicate(
    "corridor midpoint",
    vclose(approach.transform.position, { x: 0, y: 0, z: 1.25 }, 1e-12),
  );
  TestValidator.predicate(
    "faces the port",
    vclose(
      AutoMovieEngineQuaternion.rotateVector(approach.transform.rotation, {
        x: 0,
        y: 0,
        z: 1,
      }),
      { x: 0, y: 0, z: -1 },
      1e-12,
    ),
  );
  const contact: IAutoMovieMotionFrameSample = result.value.at(14);
  TestValidator.predicate(
    "contact position",
    vclose(contact.transform.position, props.port, 1e-12),
  );
  TestValidator.predicate(
    "contact velocity",
    vclose(contact.velocity, { x: 0, y: 0, z: -1 }, 1e-12),
  );

  const singular: ReturnType<typeof AutoMovieEngineMotionOrbit.dock> =
    AutoMovieEngineMotionOrbit.dock({ ...props, corridorTime: 14, end: 16 });
  TestValidator.predicate(
    "cross-track singularity",
    singular.success === false &&
      singular.type === "time" &&
      singular.axis === "corridorTime",
  );
  const reversing: ReturnType<typeof AutoMovieEngineMotionOrbit.dock> =
    AutoMovieEngineMotionOrbit.dock({ ...props, contact: 4 });
  TestValidator.predicate(
    "maximum monotone contact rate",
    reversing.success === false &&
      reversing.type === "corridor" &&
      reversing.axis === "contact" &&
      reversing.feasible?.maximum === 3 &&
      reversing.feasible.unit === "m/s",
  );

  const crossing: ReturnType<typeof AutoMovieEngineMotionOrbit.dock> =
    AutoMovieEngineMotionOrbit.dock({
      ...props,
      rate: 0,
      from: { position: { x: 0, y: 0, z: -2 }, velocity: { x: 0, y: 0, z: 0 } },
    });
  if (crossing.success === false)
    throw new Error(`Unconstrained coast refused on ${crossing.axis}`);
  const portCrossing: IAutoMovieMotionFrameSample = crossing.value.at(11);
  TestValidator.predicate(
    "the coast crosses the port at constant speed",
    vclose(portCrossing.transform.position, props.port, 1e-12) &&
      vclose(portCrossing.velocity, { x: 0, y: 0, z: 2 }, 1e-12),
  );
  TestValidator.equals<typeof crossing.value.instants>(
    "contact instant belongs to the final approach",
    [
      { time: 12, label: "corridor" },
      { time: 14, label: "contact" },
    ],
    crossing.value.instants,
  );
}
