import { AutoMovieArchetypeCar } from "@automovie/archetypes";
import { AutoMovieCoreEntity, AutoMovieCoreMotionTrajectoryPlanner } from "@automovie/core";
import type {
  IAutoMovieMotionAckermannVehicleBinding,
  IAutoMovieMotionTrajectory,
  IAutoMovieMotionPlan,
  IAutoMovieMotionOutput,
} from "@automovie/interface";
import { AutoMovieMotionCompiler, AutoMovieMotionFactory } from "@automovie/motions";
import { assert, test } from "vitest";

import type { ArchetypeRegistry } from "../../archetypes/ArchetypeRegistry";
import { playgroundVehicleDrive } from "./playgroundVehicleDrive";

test("a sedan on edited courses gives the same gallery ride and wheel tracks", (): void => {
  const model: ReturnType<typeof AutoMovieArchetypeCar.create> = AutoMovieArchetypeCar.create({ kind: "sedan" }, 42);
  if (!model.success) throw new Error(model.errors[0]!.reason);
  const car: Parameters<typeof AutoMovieArchetypeCar.vehicle>[0] = model.value;
  const vehicle: ReturnType<typeof AutoMovieArchetypeCar.vehicle> = AutoMovieArchetypeCar.vehicle(car);
  const binding: IAutoMovieMotionAckermannVehicleBinding = {
    type: "ackermannVehicle", name: "sedan", generation: 1,
    value: { vehicle, entity: AutoMovieCoreEntity.fromModel(car) },
  };
  type DriveParameters = { sedan: "ackermannVehicle"; road: "vehicleCourse" };
  const scope: AutoMovieMotionFactory.IScope<DriveParameters> = AutoMovieMotionFactory.scope("drive", {
    sedan: "ackermannVehicle", road: "vehicleCourse",
  });
  const drive: AutoMovieMotionFactory.ISlot<"ackermannDrive"> = scope.solve("corner", {
    type: "ackermannDrive", vehicle: "sedan", course: "road",
  });
  const compiled: ReturnType<typeof AutoMovieMotionCompiler.compile> = AutoMovieMotionCompiler.compile({ roots: [scope.define(drive)] });
  if (!compiled.success) throw new Error(compiled.errors[0]!.reason);
  for (const [revision, radius] of [12, 18, 12].entries()) {
    const route: IAutoMovieMotionTrajectory.ITrajectory = {
      start: { x: 0, z: 0, heading: 0 },
      legs: [{ kind: "turn", radius, angle: 90, reverse: revision === 1 }],
      cruise: 2, acceleration: 1, deceleration: 1,
    };
    const direct: ReturnType<typeof playgroundVehicleDrive> = playgroundVehicleDrive(car, vehicle, route, "sedan");
    if (!direct.success) throw new Error(direct.errors[0]!.reason);
    const path: IAutoMovieMotionTrajectory.IResult = AutoMovieCoreMotionTrajectoryPlanner.plan(route);
    if (!path.success) throw new Error(path.errors[0]!.reason);
    const result: ReturnType<IAutoMovieMotionPlan["bind"]> = compiled.value.bind([binding, {
      type: "vehicleCourse", name: "road", generation: revision,
      value: { trajectory: path.value },
    }]);
    if (!result.success) throw new Error(result.errors[0]!.reason);
    const output: IAutoMovieMotionOutput | undefined = result.value[0];
    if (output?.type !== "ackermannDrive" || !output.value.success)
      throw new Error("the admitted course must produce a drive");
    const ride: ArchetypeRegistry.IRide = playgroundVehicleDrive.ride(output.value.value);
    assert.deepEqual(ride.instants, direct.value.instants);
    for (const time of [path.value.end, 0, 1, path.value.end / 2, 1]) {
      const frame: ArchetypeRegistry.ISample = ride.at(time);
      assert.deepEqual(frame, direct.value.at(time));
      if (time === 1) {
        assert.notEqual(frame.state.frontLeftSpin, frame.state.frontRightSpin);
        assert.notEqual(frame.state.rearLeftSpin, frame.state.rearRightSpin);
      }
    }
  }
});
