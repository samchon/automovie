import type { IAutoMovieMotionFrameTargetSite } from "@automovie/interface";
import {
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanVehicleCabin,
} from "@automovie/motions";

import { vehicleAdmissionContext } from "../../../../tooling/test-runner/src/support/motions/fixtures/vehicleAdmissionContext";
import { assert, test } from "../../../../tooling/test-runner/src/support/unit";

const base: AutoMovieMotionHumanVehicleCabin.ICabin = {
  seat: { site: site("seat") },
  feet: { left: site("left-pedal"), right: site("right-pedal") },
  primaryHand: "right",
  approach: 0.75,
  scan: 0.75,
  stroke: 0.5,
  recover: 0.75,
};
const drive: AutoMovieMotionHumanVehicleCabin.IDrive = {
  ...base,
  wheel: site("wheel"),
  mirror: site("mirror"),
  selector: { target: site("selector"), angle: 4 },
};
const pilot: AutoMovieMotionHumanVehicleCabin.IPilot = {
  ...base,
  yoke: site("yoke"),
  instrument: site("instrument"),
  throttle: { target: site("throttle"), angle: 4 },
};

function site(name: string): IAutoMovieMotionFrameTargetSite {
  return { type: "site", entity: "cabin", site: name };
}

test("names the occupied primary or operating hand according to its role", () => {
  assert.throws(
    () => AutoMovieMotionHumanVehicleCabin.drive(
      vehicleAdmissionContext(drive, { right: "map" }),
    ),
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "affordance" &&
      error.axis === "primaryHand" &&
      error.value === "map",
  );
  assert.throws(
    () => AutoMovieMotionHumanVehicleCabin.pilot(
      vehicleAdmissionContext({ ...pilot, primaryHand: "left" }, { right: "clipboard" }),
    ),
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "affordance" &&
      error.axis === "lever" &&
      error.value === "clipboard",
  );
});

test("checks each named cabin phase duration before looking up the controls", () => {
  for (const phase of ["approach", "scan", "stroke", "recover"] as const)
    assert.throws(
      () => AutoMovieMotionHumanVehicleCabin.drive(
        vehicleAdmissionContext({ ...drive, [phase]: 0 }),
      ),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "parameter" &&
        error.axis === phase &&
        error.value === 0,
    );
});
