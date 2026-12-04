import { AutoMovieEngineMotionFlight } from "@automovie/engine";
import { assert } from "../../../../test/src/support/unit";

import { nclose } from "../../../../test/src/features/internal/nclose";

/** A descending circular roundout meets the runway tangent to its surface. */
export function test_engine_motion_flight_flare(): void {
  const flight = AutoMovieEngineMotionFlight.prepare({
    start: {
      position: { x: 0, y: 12, z: 0 },
      heading: 0,
      climb: -6,
      speed: 20,
      time: 2,
    },
    acceleration: 3,
    deceleration: 4,
    legs: [
      {
        type: "flare",
        ground: 2,
        height: 5,
        descent: 6,
        sink: 0.5,
        pitch: 8,
        touchdown: 20,
        speed: 0,
      },
    ],
  });
  if (!flight.success) throw new Error(flight.fix);
  const time = flight.value.instants.find(
    (instant) => instant.label === "touchdown",
  )!.time;
  const contact = flight.value.at(time);
  const before = flight.value.at(time - 0.001);
  assert.ok(
    before.transform.position.y > 2 &&
    before.velocity.y < 0 &&
    before.velocity.y >= -0.5 &&
    nclose(contact.transform.position.y, 2, 1e-10),
    "the incoming path reaches runway height within the touchdown sink bound",
  );
}
