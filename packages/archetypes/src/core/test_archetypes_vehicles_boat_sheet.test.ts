import {
  AutoMovieArchetypeBoat,
  AutoMovieArchetypeSea,
} from "@automovie/archetypes";
import {
  AutoMovieEngineEntity,
  AutoMovieEngineMotionTrajectoryPlanner,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionGround,
  IAutoMovieMotionTrajectory,
  IAutoMovieMotionVehicleDrive,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
  IAutoMovieVehicle,
  IAutoMovieVehicleHull,
} from "@automovie/interface";
import { AutoMovieMotionVehicle } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * A boat's sheet floats and rows its own entity through the vehicle law as the
 * boat's geometry and cited stroke figures say.
 *
 * Scenarios:
 *
 * 1. A rowboat's sheet names its oarlocks and oars, the stroke, `ARC`, `SLIP` and
 *    Kleshnev's rhythm over `RATES`, and floats on four waterline points; a
 *    canoe's sheet has the hull and no oars.
 * 2. Rowed along a straight at a steady 1.5 m/s, each catch `catch<k>` falls `k ·
 *    STROKE / v` seconds after the start, the oarlocks stand at `ARC.catch`
 *    there with the blade at its touch lift, and at half a drive's share past
 *    it the blade is covered at lift 0.
 * 3. On a sea surface sloped `0.1` along `+X` and raised 0.3 m, the hull's root
 *    sits 0.3 m above still water at the origin's plan position and its up axis
 *    is the plane's normal `(−0.1, 1, 0) / |·|`. The sea's surface
 *    (`AutoMovieArchetypeSea.surface`) is its elevation at a second, and a hull
 *    on it heaves off still water by less than the sea's crest.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the sheet's cited stroke figures, the catches' instants and sweep, the covered blade and the floated hull with the expectation each is held to.
 * @evidence contracts/development/testing.md#behavioral-verification Plans real boats' sheets over their own entities through `AutoMovieMotionVehicle.drive`, on still water and on two surfaces, and reads the planned poses and instants.
 * @evidence contracts/development/testing.md#independent-expectations The catches come from the stroke and the steady speed, the sweeps from `ARC`, the floated height and normal from the authored plane and the sea's own elevations; a wrong stroke, sign, slip or support point fails them.
 */
export function test_archetypes_vehicles_boat_sheet(): void {
  // 1. The sheets.
  const boat: ReturnType<typeof AutoMovieArchetypeBoat.create> =
    AutoMovieArchetypeBoat.create({ kind: "rowboat" }, 2);
  const sheet: IAutoMovieVehicleHull<AutoMovieArchetypeBoat.Affordance> =
    AutoMovieArchetypeBoat.vehicle(boat);
  const oars: IAutoMovieVehicle.IOars<AutoMovieArchetypeBoat.Affordance> =
    sheet.oars!;
  TestValidator.predicate(
    "the rowboat's oars carry the cited stroke figures",
    oars.sweep.join() === "leftOarlock,rightOarlock" &&
      oars.lift.join() === "leftOar,rightOar" &&
      oars.stroke === AutoMovieArchetypeBoat.STROKE &&
      oars.slip.catch === AutoMovieArchetypeBoat.SLIP.catch &&
      oars.slip.finish === AutoMovieArchetypeBoat.SLIP.finish &&
      oars.rhythm.minimum === AutoMovieArchetypeBoat.RATES[0] &&
      oars.rhythm.maximum === AutoMovieArchetypeBoat.RATES[1] &&
      nclose(
        oars.rhythm.slope * 30 + oars.rhythm.intercept,
        AutoMovieArchetypeBoat.drive(30),
        1e-12,
      ) &&
      oars.feather === undefined,
  );
  TestValidator.predicate(
    "the hull floats on four waterline points",
    sheet.samples.length === 4 &&
      sheet.samples.every((p: IAutoMovieVector3): boolean => p.y === 0),
  );
  const canoe: ReturnType<typeof AutoMovieArchetypeBoat.create> =
    AutoMovieArchetypeBoat.create({ kind: "canoe" });
  TestValidator.equals(
    "a canoe has no oars",
    AutoMovieArchetypeBoat.vehicle(canoe).oars,
    undefined,
  );

  // 2. The catches and the sweep on still water.
  const v: number = 1.5;
  const trajectory: IAutoMovieMotionTrajectory.IPlan = planned({
    start: { x: 0, z: 0, heading: 0 },
    legs: [{ kind: "straight", length: 12 }],
    cruise: v,
    startSpeed: v,
    endSpeed: v,
  });
  const rowed: IAutoMovieMotionEntityPlan<string> = drive(
    boat,
    sheet,
    trajectory,
  );
  const start: number = trajectory.knots[0]!;
  const drive0: number = AutoMovieArchetypeBoat.drive(
    AutoMovieArchetypeBoat.rate(v),
  );
  for (const k of [1, 2, 3]) {
    const at: number = start + (k * oars.stroke) / v;
    const instant: IAutoMovieMotionEntityPlan.IInstant | undefined =
      rowed.instants.find(
        (each: IAutoMovieMotionEntityPlan.IInstant): boolean =>
          each.name === `catch${k}`,
      );
    TestValidator.predicate(
      `catch ${k} falls a whole stroke on`,
      instant !== undefined && nclose(instant.time, at, 1e-6),
    );
    const caught: Partial<Record<string, number>> = rowed.pose(at).travels;
    TestValidator.predicate(
      `the oars stand at the catch with the blade at the water at catch ${k}`,
      nclose(caught.leftOarlock!, oars.catch, 1e-6) &&
        nclose(caught.rightOarlock!, oars.catch, 1e-6) &&
        nclose(caught.leftOar!, oars.touch, 1e-6),
    );
    const mid: Partial<Record<string, number>> = rowed.pose(
      at + ((drive0 / 2) * oars.stroke) / v,
    ).travels;
    TestValidator.predicate(
      `the blade is covered mid drive after catch ${k}`,
      nclose(mid.leftOar!, 0, 1e-9) &&
        nclose(mid.leftOarlock!, (oars.catch - oars.finish) / 2, 1e-6),
    );
  }

  // 3. Floated on a plane and on the sea.
  const plane: IAutoMovieMotionGround = {
    height: (x: number): number => 0.3 + 0.1 * x,
  };
  const floated: IAutoMovieMotionEntityPlan<string> = drive(
    boat,
    sheet,
    trajectory,
    (): IAutoMovieMotionGround => plane,
  );
  const t: number = start + 2;
  const root: IAutoMovieRigidTransform = floated.pose(t).root;
  const up: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    root.rotation,
    { x: 0, y: 1, z: 0 },
  );
  const n: number = Math.hypot(0.1, 1);
  TestValidator.predicate(
    "the hull rides the plane's height and normal",
    nclose(
      root.position.y,
      plane.height(root.position.x, root.position.z),
      1e-9,
    ) &&
      nclose(up.x, -0.1 / n, 1e-9) &&
      nclose(up.y, 1 / n, 1e-9) &&
      nclose(up.z, 0, 1e-9),
  );
  const sea: AutoMovieArchetypeSea.ISea = AutoMovieArchetypeSea.of({
    height: 0.4,
    heading: 35,
    seed: 1050,
  });
  TestValidator.predicate(
    "the sea's surface is its elevation at a second",
    [0, 1.3, 4.7].every((seconds: number): boolean =>
      nclose(
        AutoMovieArchetypeSea.surface(sea, seconds).height(2, -3),
        sea.elevation(2, -3, seconds),
        0,
      ),
    ),
  );
  const swell: IAutoMovieMotionEntityPlan<string> = drive(
    boat,
    sheet,
    trajectory,
    (seconds: number): IAutoMovieMotionGround =>
      AutoMovieArchetypeSea.surface(sea, seconds),
  );
  const still: number = trajectory.at(t).placement.translation.y;
  TestValidator.predicate(
    "the hull heaves on the sea",
    Math.abs(swell.pose(t).root.position.y - still) > 1e-4 &&
      Math.abs(swell.pose(t).root.position.y - still) < sea.crest,
  );
}

/* A trajectory planned, or the test's failure. */
function planned(
  trajectory: IAutoMovieMotionTrajectory.ITrajectory,
): IAutoMovieMotionTrajectory.IPlan {
  const result: IAutoMovieMotionTrajectory.IResult =
    AutoMovieEngineMotionTrajectoryPlanner.plan(trajectory);
  if (!result.success) throw new Error(result.reason);
  return result.plan;
}

/* A boat's sheet driven over its own entity, or the test's failure. */
function drive(
  boat: ReturnType<typeof AutoMovieArchetypeBoat.create>,
  vehicle: IAutoMovieVehicle,
  trajectory: IAutoMovieMotionTrajectory.IPlan,
  surface?: (seconds: number) => IAutoMovieMotionGround,
): IAutoMovieMotionEntityPlan<string> {
  const result: IAutoMovieMotionVehicleDrive.IResult<string> =
    AutoMovieMotionVehicle.drive({
      entity: AutoMovieEngineEntity.fromModel(boat),
      vehicle,
      trajectory,
      ...(surface === undefined ? {} : { surface }),
    });
  if (!result.success) throw new Error(result.reason);
  return result.plan;
}
