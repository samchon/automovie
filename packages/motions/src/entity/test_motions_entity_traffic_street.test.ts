import {
  AutoMovieEngineMotionTrajectoryPlanner,
  type AutoMovieEngineMotionTraffic,
} from "@automovie/engine";
import type { IAutoMovieMotionTrajectory } from "@automovie/interface";
import { AutoMovieMotionTraffic } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../test/src/features/internal/nclose";
import { vclose } from "../../../../test/src/features/internal/vclose";

/**
 * Pins lane geometry, vehicle order and the signal cue at the street entry.
 *
 * Scenarios:
 *
 * 1. A lane drawn from seconds 30 to 40 hosts vehicles in seconds 8 to 10.
 * 2. A follower enters late, but the plans stay in input order.
 * 3. A leader waiting at a red line publishes `go` at the green cue.
 * 4. An unknown entry lane passes back the traffic kernel's refusal.
 */
export function test_motions_entity_traffic_street(): void {
  const route: IAutoMovieMotionTrajectory.IResult =
    AutoMovieEngineMotionTrajectoryPlanner.timed([
      { time: 30, x: 3, z: 20 },
      { time: 40, x: 3, z: 70 },
    ]);
  if (!route.success) throw new Error(route.reason);
  const leader: AutoMovieEngineMotionTraffic.IVehicle = {
    id: "leader",
    lane: "main",
    distance: 12,
    speed: 0,
    length: 4,
    width: 2,
    start: 8,
  };
  const follower: AutoMovieEngineMotionTraffic.IVehicle = {
    ...leader,
    id: "follower",
    distance: 5,
    start: 8.25,
  };
  const props: AutoMovieMotionTraffic.IStreet = {
    lanes: [{ id: "main", trajectory: route.plan, width: 3.5, limit: 10 }],
    vehicles: [follower, leader],
    start: 8,
    end: 10,
    step: 0.25,
    signals: [
      { lane: "main", distance: 12, light: (t) => t < 9 ? "red" : "green" },
    ],
  };
  const result: AutoMovieMotionTraffic.IResult = AutoMovieMotionTraffic.street(
    props,
  );
  if (!result.success) throw new Error(result.fix);
  TestValidator.equals(
    "vehicle order",
    result.value.map((drive) => drive.id),
    ["follower", "leader"],
  );
  const [following, leading] = result.value;
  TestValidator.predicate(
    "vehicle entry uses its own time and lane distance",
    nclose(following!.start, 8.25, 1e-9) &&
      following!.lane(8.25) === "main" &&
      vclose(following!.at(8.25).transform.position, { x: 3, y: 0, z: 25 }, 1e-9) &&
      nclose(leading!.start, 8, 1e-9) &&
      nclose(leading!.end, 10, 1e-9),
  );
  TestValidator.predicate(
    "green light publishes the go event at its film second",
    leading!.events.some(
      (event) => event.type === "go" && nclose(event.time, 9, 1e-9),
    ),
  );
  const refused: AutoMovieMotionTraffic.IResult = AutoMovieMotionTraffic.street(
    {
      ...props,
      vehicles: [{ ...leader, lane: "unconnected" }],
    },
  );
  TestValidator.predicate(
    "unconnected lane is reported on the vehicle",
    !refused.success && refused.type === "lanes" && refused.axis === "vehicles[0].lane",
  );
}
