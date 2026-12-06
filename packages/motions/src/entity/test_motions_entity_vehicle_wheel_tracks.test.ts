import {
  AutoMovieEngineEntity,
  type AutoMovieEngineGroundImprint,
} from "@automovie/engine";
import type {
  IAutoMovieMotionGround,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionVehicle } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../test/src/features/internal/nclose";
import { vclose } from "../../../../test/src/features/internal/vclose";
import { vehicleEntities } from "../../../../test/src/support/motions/vehicleEntities";

/**
 * A placed car presses two successive pairs of tyre-track sections.
 *
 * Scenarios:
 * 1. A nonzero film start places the rear wheels at the prescribed road
 *    patches. The second pair presses one second later as the wheels arrive.
 * 2. The independent loads give different depths which persist after release.
 *    Rigid road keeps its original height and records no press.
 * 3. Refuse a non-wheel link, a patch under the opposite wheel, a road below
 *    the tread, and a section outside the drive window.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the placed tyres, film timing, material response and contact refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Drives the car and reads its placed wheel frames and the public imprint history.
 * @evidence contracts/development/testing.md#independent-expectations Uses the authored axle, one second of constant acceleration, and normal load divided by rectangle area for the expected marks.
 */
export function test_motions_entity_vehicle_wheel_tracks(): void {
  type Link = vehicleEntities.CarLink;
  type Contact = AutoMovieMotionVehicle.IImprintContact<Link>;
  const { entity, vehicle } = vehicleEntities.car();
  const ground: IAutoMovieMotionGround = { height: (): number => 0 };
  const drive = AutoMovieMotionVehicle.drive({
    entity,
    vehicle,
    trajectory: vehicleEntities.plan({
      start: { x: 0, z: 2 + vehicleEntities.WHEELBASE / 2, heading: 0 },
      legs: [{ kind: "straight", length: 5 }],
      cruise: 2,
      acceleration: 2,
      deceleration: 2,
      time: 2,
    }),
  });
  if (!drive.success) throw new Error(drive.reason);
  const wheels: readonly [Link, Link] = ["rearLeftSpin", "rearRightSpin"];
  const placed = AutoMovieEngineEntity.prepare(entity).links!(wheels);
  for (const t of [2, 3]) {
    const frames = placed(drive.plan.pose(t));
    TestValidator.predicate(`both displayed rear centres at ${t} s`,
      vclose(frames[wheels[0]]!.position, { x: 0.75, y: 0.3, z: t }, 1e-10) &&
      vclose(frames[wheels[1]]!.position, { x: -0.75, y: 0.3, z: t }, 1e-10),
    );
  }

  const material: AutoMovieEngineGroundImprint.IMaterial = {
    compliance: 0.00001,
    depth: 0.02,
    compression: 1,
    repose: 45,
    spacing: 0.25,
  };
  const contacts: readonly Contact[] = [
    section(2, wheels[0], 0.75, 300),
    section(2, wheels[1], -0.75, 600),
    section(3, wheels[0], 0.75, 300),
    section(3, wheels[1], -0.75, 600),
  ];
  const props: AutoMovieMotionVehicle.IImprint<Link> = {
    plan: drive.plan,
    vehicle,
    ground,
    material,
    contacts,
  };
  const result = AutoMovieMotionVehicle.imprint(props);
  if (!result.success) throw new Error(`${result.axis}: ${result.fix}`);
  const { at, prints, sunk } = result.value;
  TestValidator.equals(
    "pair presses follow the drive's clock",
    prints.map(({ time }) => time),
    [2, 2, 3, 3],
  );
  TestValidator.predicate("the second sections appear at their authored start",
    at(1.999).height(0.75, 2) === 0 && at(2.999).height(0.75, 3) === 0 &&
    nclose(at(3).height(0.75, 3), -0.006, 1e-12),
  );
  const released: IAutoMovieMotionGround = at(5);
  TestValidator.predicate("both tracks retain their separately loaded depths",
    [2, 3].every((z: number): boolean =>
      nclose(released.height(0.75, z), -0.006, 1e-12) &&
      nclose(released.height(-0.75, z), -0.012, 1e-12) &&
      released.height(0, z) === 0,
    ),
  );
  TestValidator.predicate("bearing intervals end at the section boundary",
    nclose(sunk(0)(2), 0.006, 1e-12) && sunk(0)(3) === 0 &&
    nclose(sunk(2)(3), 0.006, 1e-12) && sunk(2)(4) === 0,
  );

  const rigid = AutoMovieMotionVehicle.imprint({
    ...props,
    material: { ...material, compliance: 0 },
  });
  TestValidator.predicate(
    "rigid road remains unchanged",
    rigid.success && rigid.value.at(5) === ground && rigid.value.prints.length === 0,
  );

  const refused: readonly [string, AutoMovieMotionVehicle.IImprint<Link>][] = [
    ["wheel", { ...props, contacts: [{ ...contacts[0]!, wheel: "column" }] }],
    ["outline", { ...props, contacts: [{ ...contacts[1]!, wheel: wheels[0] }] }],
    ["ground", { ...props, ground: { height: (): number => -0.01 } }],
    ["start", { ...props, contacts: [{ ...contacts[0]!, start: 1.99 }] }],
  ];
  for (const [field, invalid] of refused) {
    const outcome = AutoMovieMotionVehicle.imprint(invalid);
    TestValidator.predicate(
      `contact refusal on ${field}`,
      !outcome.success && outcome.type === "contact" && outcome.axis === `contacts[0].${field}`,
    );
  }

  function section(start: number, wheel: Link, x: number, load: number): Contact {
    const outline: readonly IAutoMovieVector3[] = [
      { x: x - 0.25, y: 0, z: start - 0.5 },
      { x: x + 0.25, y: 0, z: start - 0.5 },
      { x: x + 0.25, y: 0, z: start + 0.5 },
      { x: x - 0.25, y: 0, z: start + 0.5 },
    ];
    return { wheel, start, end: start + 1, load, outline };
  }
}
