import { AutoMovieArchetypeCar } from "@automovie/archetypes";
import { nclose } from "@automovie/config";
import { AutoMovieCoreEntity } from "@automovie/core";
import type {
  IAutoMovieArticulatedRig,
  IAutoMovieMotionAckermannVehicleBinding,
  IAutoMovieMotionCycle,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionGround,
  IAutoMovieMotionHumanObject,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionOutput,
  IAutoMovieMotionPose,
  IAutoMovieMotionPlan,
  IAutoMovieMotionTrajectory,
  IAutoMovieMotionVehicleCourseBinding,
  IAutoMovieMotionVehicleDrive,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionCompiler } from "../../../primitives/compiler/AutoMovieMotionCompiler";
import { AutoMovieMotionFactory } from "../../../primitives/compiler/AutoMovieMotionFactory";
import { drive } from "../../nonhuman-transport/vehicle-motion/drive";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import type { IPropDemand } from "../../human-performance-reading/display/IPropDemand";
import { bindDisplaySite } from "../../human-performance-reading/display/bindDisplaySite";
import { prepareDisplayProp } from "../../human-performance-reading/display/prepareDisplayProp";
import { prepareHumanPerformanceSite } from "../../human-performance-reading/prepareHumanPerformanceSite";
import { lowerMotionFilmInput } from "../film/lowerMotionFilmInput";
import { HumanPerformanceState } from "../../performance-state/HumanPerformanceState";
import { assertDeepClose } from "../../test/motions/assertDeepClose";
import { vehicleEntities } from "../../test/motions/vehicleEntities";
import { requireArchetypeFixture } from "../../test/requireArchetypeFixture";

function driving(): IAutoMovieMotionPlan {
  type DriveParameters = { car: "ackermannVehicle"; road: "vehicleCourse" };
  const scope: AutoMovieMotionFactory.IScope<DriveParameters> = AutoMovieMotionFactory.scope("drive", {
    car: "ackermannVehicle",
    road: "vehicleCourse",
  });
  const ride: AutoMovieMotionFactory.ISlot<"ackermannDrive"> = scope.solve("turn", {
    type: "ackermannDrive", vehicle: "car", course: "road",
  });
  const compiled: ReturnType<typeof AutoMovieMotionCompiler.compile> = AutoMovieMotionCompiler.compile({ roots: [scope.define(ride)] });
  if (!compiled.success) assert.fail(compiled.errors[0]!.reason);
  return compiled.value;
}

function car(): IAutoMovieMotionAckermannVehicleBinding {
  return { type: "ackermannVehicle", name: "car", generation: 1, value: vehicleEntities.car() };
}

function turn(radius: number, reverse: boolean = false): IAutoMovieMotionVehicleCourseBinding {
  const trajectory: IAutoMovieMotionTrajectory.IPlan = vehicleEntities.plan({
    start: { x: 0, z: 0, heading: 0 },
    legs: [{ kind: "turn", radius, angle: 90, reverse }],
    cruise: 2,
    acceleration: 1,
    deceleration: 1,
  });
  return { type: "vehicleCourse", name: "road", generation: 1, value: { trajectory } };
}

function bind(
  program: IAutoMovieMotionPlan,
  vehicle: IAutoMovieMotionAckermannVehicleBinding,
  course: IAutoMovieMotionVehicleCourseBinding,
): IAutoMovieMotionVehicleDrive.IResult<string> {
  const result: ReturnType<IAutoMovieMotionPlan["bind"]> = program.bind([vehicle, course]);
  if (!result.success) assert.fail(result.errors[0]!.reason);
  const drive: IAutoMovieMotionOutput | undefined = result.value[0];
  assert.ok(drive?.type === "ackermannDrive");
  return drive.value;
}

function admitted(result: IAutoMovieMotionVehicleDrive.IResult<string>): IAutoMovieMotionEntityPlan {
  if (!result.success) assert.fail(result.errors[0]!.reason);
  return result.value;
}

test("a compiled turn places wheel sites without full poses and preserves rejected travels", (): void => {
  type Car = Parameters<typeof AutoMovieArchetypeCar.vehicle>[0];
  const sedan: Car = requireArchetypeFixture(
    AutoMovieArchetypeCar.create({ kind: "sedan", model: "corolla" }, 42),
  );
  const drive: IAutoMovieMotionEntityPlan = admitted(bind(driving(), {
    type: "ackermannVehicle", name: "car", generation: 1,
    value: { entity: AutoMovieCoreEntity.fromModel(sedan), vehicle: AutoMovieArchetypeCar.vehicle(sedan) },
  }, turn(12)));
  // Start with a non-rest pose so a rejection must retain its existing spin.
  const posed: Car = requireArchetypeFixture(sedan.articulate({ wheel: 30, frontLeftSpin: 120 }));
  let full: number = 0;
  let prepared: number = 0;
  function performance(narrow: boolean): HumanPerformanceState {
    const model: IAutoMovieMotionHumanObject.IModel = {
      affordances: posed.affordances,
      articulate(state: Readonly<Record<string, number>>): ReturnType<Car["articulate"]> {
        if (narrow) ++full;
        return posed.articulate(state);
      },
      ...(narrow ? {
        prepareArticulateSite(): ReturnType<Car["prepareArticulateSite"]> {
          ++prepared;
          return posed.prepareArticulateSite();
        },
      } : {}),
    };
    const prop: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
      "car", model, { type: "floor", at: { x: 0, y: 0, z: 0 }, yaw: 0 },
    );
    const lowered = lowerMotionFilmInput({
      seed: "unit", performers: [], props: [prop], composition: { type: "parallel", parts: [] },
    });
    assert.ok(lowered.success);
    const self: HumanPerformanceState = new HumanPerformanceState(lowered.value);
    self.props[0]!.frame = drive.root!;
    self.props[0]!.travel = (time: number): Record<string, number> => {
      const { travels }: IAutoMovieMotionPose<string> = drive.pose(time);
      return {
        wheel: travels.wheel!,
        frontLeftSpin: time === drive.end ? -60 : travels.frontLeftSpin! % 360,
      };
    };
    return self;
  }
  const selected: HumanPerformanceState = performance(true);
  const complete: HumanPerformanceState = performance(false);
  function display(self: HumanPerformanceState): ReturnType<typeof prepareDisplayProp> {
    const demand: IPropDemand = { state: self.props[0]!, sites: [], siteIds: [], frame: true, travel: false };
    demand.requestedSites = [bindDisplaySite(demand, "frontLeftWheel"), bindDisplaySite(demand, "frontLeftSpin")];
    return prepareDisplayProp(demand);
  }
  const fast: ReturnType<typeof display> = display(selected);
  const slow: ReturnType<typeof display> = display(complete);
  const seeks: readonly number[] = [drive.start, drive.end / 2, drive.end, drive.start, drive.end, drive.end / 2];
  for (const time of seeks) {
    const projected: ReturnType<typeof fast.sample> = fast.sample(time, false, undefined, undefined);
    const material: ReturnType<typeof slow.sample> = slow.sample(time, false, undefined, undefined);
    assertDeepClose(fast.project(projected), slow.project(material), "two sites share one set of findings", 1e-12);
    assert.equal((projected.diagnostics?.length ?? 0) > 0, time === drive.end);
  }
  for (const id of ["frontLeftWheel", "frontLeftSpin", "absent"]) {
    const read: ReturnType<typeof prepareHumanPerformanceSite> = prepareHumanPerformanceSite(selected, "car", id);
    const baseline: typeof read = prepareHumanPerformanceSite(complete, "car", id);
    for (const time of seeks) {
      const site: ReturnType<typeof read> = read(time);
      assertDeepClose(site, baseline(time), id, 1e-12);
      assert.equal(site.value === null, id === "absent");
      assert.equal(site.success, id !== "absent" && time !== drive.end);
      if (!site.success && id === "absent") {
        assert.equal(site.errors.at(-1)!.axis, "point");
        assert.equal(site.errors.length > 1, time === drive.end);
      }
    }
  }
  assert.equal(prepared, 1);
  assert.equal(full, 0);
});

test("a course edit retains only rig work and each wheel travels its own signed arc", (): void => {
  const program: IAutoMovieMotionPlan = driving();
  let reads: number = 0;
  function observed(): IAutoMovieMotionAckermannVehicleBinding {
    const binding: IAutoMovieMotionAckermannVehicleBinding = car();
    const { entity }: typeof binding.value = binding.value;
    // Rest transforms are consumed by kinematics. A course edit still
    // needs the spin joints but has no reason to resolve the axles again.
    const bones: IAutoMovieArticulatedRig.IBone<string>[] = entity.rig.bones.map(
      (bone: IAutoMovieArticulatedRig.IBone<string>): IAutoMovieArticulatedRig.IBone<string> => ({
        ...bone,
        get rest(): typeof bone.rest {
          ++reads;
          return bone.rest;
        },
      }),
    );
    return {
      ...binding,
      value: { ...binding.value, entity: { ...entity, rig: { ...entity.rig, bones } } },
    };
  }
  const vehicle: IAutoMovieMotionAckermannVehicleBinding = observed();
  const forward: IAutoMovieMotionVehicleCourseBinding = turn(12);
  const backward: IAutoMovieMotionVehicleCourseBinding = { ...turn(12, true), generation: 2 };
  const first: IAutoMovieMotionEntityPlan = admitted(bind(program, vehicle, forward));
  const prepared: number = reads;
  assert.ok(prepared > 0);
  const last: IAutoMovieMotionPose<string> = first.pose(first.end);
  assert.equal(reads, prepared);
  const repeat: IAutoMovieMotionEntityPlan = admitted(bind(program, { ...vehicle }, { ...forward }));
  assert.equal(repeat, first);
  const next: IAutoMovieMotionEntityPlan = admitted(bind(program, vehicle, backward));
  assert.equal(reads, prepared);
  const { rear, track, wheelbase }: typeof vehicle.value.vehicle = vehicle.value.vehicle;
  const axle: number = Math.sqrt(12 ** 2 - rear ** 2);
  const inner: number = axle - track / 2;
  const outer: number = axle + track / 2;
  for (const [ride, course, sign] of [[first, forward, 1], [next, backward, -1]] as const) {
    const direct: IAutoMovieMotionEntityPlan = admitted(drive({ ...vehicle.value, ...course.value }));
    assert.deepEqual(ride.instants, direct.instants);
    for (const time of [ride.end, ride.start, ride.end / 2, ride.end]) {
      assert.deepEqual(ride.pose(time), direct.pose(time));
      assert.deepEqual(ride.root!(time), direct.root!(time));
      assert.deepEqual(ride.rate(time), direct.rate(time));
    }
    const travel: IAutoMovieMotionPose<string>["travels"] = ride.pose(ride.end).travels;
    const left: number = sign > 0 ? inner : outer;
    const right: number = sign > 0 ? outer : inner;
    for (const [link, radius] of [
      ["rearLeftSpin", left], ["rearRightSpin", right],
      ["frontLeftSpin", Math.hypot(left, wheelbase)],
      ["frontRightSpin", Math.hypot(right, wheelbase)],
    ] as const) {
      const degrees: number = 90 * radius / vehicleEntities.RADIUS;
      assert.ok(nclose(travel[link]!, sign * degrees), link);
      const cycle: IAutoMovieMotionCycle = ride.cycles.find((c: IAutoMovieMotionCycle): boolean => c.name === `spin:${link}`)!;
      assert.ok(nclose(cycle.count(ride.end) + cycle.phase(ride.end), degrees / 360));
    }
    assert.equal(ride.pose(ride.start).travels.rearLeftSpin, 0);
    assert.throws((): IAutoMovieMotionPose<string> => ride.pose(Infinity), RangeError);
  }
  // Both direct controls above prepare a rig. A new rig revision must too.
  const before: number = reads;
  admitted(bind(program, { ...vehicle, generation: 2 }, backward));
  assert.equal(reads, before + prepared);
  const changed: IAutoMovieMotionAckermannVehicleBinding = observed();
  changed.value.vehicle.wheels[0]!.radius *= 2;
  const replacement: IAutoMovieMotionEntityPlan = admitted(bind(program, { ...changed, generation: 2 }, backward));
  assert.equal(reads, before + 2 * prepared);
  assert.ok(nclose(
    replacement.pose(next.end).travels.frontLeftSpin! * 2,
    next.pose(next.end).travels.frontLeftSpin!,
  ));
  assert.deepEqual(first.pose(first.end), last);
});

test("refusal leaves the accepted drive intact and live surfaces keep their observation order", (): void => {
  const program: IAutoMovieMotionPlan = driving();
  const vehicle: IAutoMovieMotionAckermannVehicleBinding = car();
  const course: IAutoMovieMotionVehicleCourseBinding = turn(12);
  const initial: IAutoMovieMotionEntityPlan = admitted(bind(program, vehicle, course));
  const tight: IAutoMovieMotionVehicleCourseBinding = turn(2);
  const expected: IAutoMovieMotionVehicleDrive.IResult<string> = drive({ ...vehicle.value, ...tight.value });
  assert.equal(expected.success, false);
  const denied: IAutoMovieMotionVehicleDrive.IResult<string> = bind(program, vehicle, {
    ...tight,
    value: {
      trajectory: tight.value.trajectory,
      get surface(): never {
        return assert.fail("a refused bend never reaches the surface");
      },
    },
  });
  assert.deepEqual(denied, expected);
  assert.equal(admitted(bind(program, vehicle, course)), initial);
  const calls: number[] = [];
  const live: IAutoMovieMotionVehicleCourseBinding = {
    ...course,
    value: {
      trajectory: course.value.trajectory,
      surface(time: number): IAutoMovieMotionGround {
        calls.push(time);
        return { height: (): number => 0 };
      },
    },
  };
  for (let i: number = 0; i < 2; ++i) {
    const ride: IAutoMovieMotionEntityPlan = admitted(bind(program, vehicle, live));
    ride.pose(2);
    ride.root!(1);
    assert.equal(ride.rate(2), null);
  }
  assert.deepEqual(calls, [0, 2, 1, 0, 2, 1]);
  let enabled: boolean = false;
  const switching: IAutoMovieMotionVehicleCourseBinding = {
    ...course,
    value: {
      trajectory: course.value.trajectory,
      get surface(): typeof live.value.surface { return enabled ? live.value.surface : undefined; },
    },
  };
  calls.length = 0;
  admitted(bind(program, vehicle, switching));
  assert.deepEqual(calls, []);
  enabled = true;
  admitted(bind(program, vehicle, switching));
  assert.deepEqual(calls, [0]);
});
