import type { IAutoMovieMotionFrameTargetSite } from "@automovie/interface";
import {
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanVehicleRiding,
} from "@automovie/motions";

import { vehicleAdmissionContext } from "../../../../tooling/test-runner/src/support/motions/fixtures/vehicleAdmissionContext";
import { assert, test } from "../../../../tooling/test-runner/src/support/unit";

const handlebars: AutoMovieMotionHumanVehicleRiding.IHandlebarRide = {
  site: site("saddle"),
  feet: { left: site("left-peg"), right: site("right-peg") },
  grips: { left: site("left-bar"), right: site("right-bar") },
  approach: 0.5,
  duration: 2,
};
const bull: AutoMovieMotionHumanVehicleRiding.IMechanicalBull = {
  site: site("saddle"),
  handle: site("handle"),
  hand: "right",
  approach: 0.5,
  duration: 2,
};

function site(name: string): IAutoMovieMotionFrameTargetSite {
  return { type: "site", entity: "carrier", site: name };
}

test("names the occupied bar hand for either seated handlebar ride", () => {
  for (const [plan, side] of [
    [AutoMovieMotionHumanVehicleRiding.rideMotorcycle, "left"],
    [AutoMovieMotionHumanVehicleRiding.rideScooter, "right"],
  ] as const)
    assert.throws(
      () => plan(vehicleAdmissionContext(handlebars, { [side]: "bag" })),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "affordance" &&
        error.axis === `grips.${side}` &&
        error.value === "bag",
    );
});

test("admits the free hand on a one-handed ride even while the other holds a prop", () => {
  assert.throws(
    () => AutoMovieMotionHumanVehicleRiding.rideMechanicalBull(
      vehicleAdmissionContext({ ...bull, duration: 0 }, { left: "flag" }),
    ),
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "parameter" &&
      error.axis === "duration",
  );
  assert.throws(
    () => AutoMovieMotionHumanVehicleRiding.rideMechanicalBull(
      vehicleAdmissionContext(bull, { right: "flag" }),
    ),
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "affordance" &&
      error.axis === "hand" &&
      error.value === "flag",
  );
});
