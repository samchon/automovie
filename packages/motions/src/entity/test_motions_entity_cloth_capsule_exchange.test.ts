import type { IAutoMovieRigidTransform } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../test/src/features/internal/nclose";
import { qclose } from "../../../../test/src/features/internal/qclose";
import { vclose } from "../../../../test/src/features/internal/vclose";
import {
  ClothCapsuleExchangeFixture,
} from "../../../../test/src/support/motions/entity/internal/ClothCapsuleExchangeFixture";

type IExchange = ClothCapsuleExchangeFixture.IExchange;
type IPlan = ClothCapsuleExchangeFixture.IPlan;
type ISample = ClothCapsuleExchangeFixture.ISample;
const { fixture, prepare, refuses }: typeof ClothCapsuleExchangeFixture = ClothCapsuleExchangeFixture;

/**
 * Read a finite capsule prop and its pinned cloth on one film clock.
 *
 * Scenarios:
 * 1. A capsule mounted off the entity's root advances into one free vertex.
 *    Its normal reaction conserves linear momentum for that projection.
 * 2. The reaction changes the prop's next placement and the cloth's next
 *    projected position. An out-of-reach prop travels without any reaction.
 * 3. Move one pin on the last step, repeat and reverse seeks, and check the
 *    held samples and end poses through the public cloth and prop readers.
 * 4. Admit exact entry tangency. Refuse entry and prescribed-pin overlap,
 *    repeated pins, and masses, offsets or clocks that prevent a finite read.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Identifies the contact, moving pin, held samples and located refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares the physical exchange at the public Motions entry and measures the cloth vertices, displayed entity root and prop velocity at authored seconds.
 * @evidence contracts/development/testing.md#independent-expectations The mounted capsule travels 3/16 m to x = -3/16, leaving its surface at x = 1/16. The free two-kilogram vertex gains 1/2 N s, so the two-kilogram prop loses 1/4 m/s and travels only 1/8 m on the next step.
 */
export function test_motions_entity_cloth_capsule_exchange(): void {
  const props: IExchange = fixture();
  const { start }: IExchange = props;
  const plan: IPlan = prepare(props);
  const far: IPlan = prepare({
    ...props,
    from: { ...props.from, position: { x: -9 / 4, y: 0, z: 0 } },
  });
  const tolerance: number = 1e-12;
  const first: ISample = plan.at(start + 1 / 4);
  const second: ISample = plan.at(start + 1 / 2);
  const firstRoot: IAutoMovieRigidTransform = plan.prop.pose(
    start + 1 / 4,
  ).root;
  const secondRoot: IAutoMovieRigidTransform = plan.prop.pose(
    start + 1 / 2,
  ).root;
  TestValidator.predicate(
    "the mounted capsule gives the cloth half a newton-second and receives its opposite",
    plan.prop.entity === props.prop &&
      vclose(firstRoot.position, { x: -7 / 16, y: 0, z: 0 }, tolerance) &&
      qclose(firstRoot.rotation, props.from.rotation, tolerance) &&
      nclose(first.positions[0]!, 1 / 16, tolerance) &&
      nclose(first.velocities[0]!, 1 / 4, tolerance) &&
      vclose(first.propVelocity, { x: 1 / 2, y: 0, z: 0 }, tolerance) &&
      nclose(2 * first.velocities[0]! + 2 * first.propVelocity.x, 2 * props.velocity.x, tolerance),
  );
  const farSecond: ISample = far.at(start + 1 / 2);
  TestValidator.predicate(
    "the reduced next prop displacement places the cloth on the new capsule surface",
    vclose(secondRoot.position, { x: -5 / 16, y: 0, z: 0 }, tolerance) &&
      nclose(second.positions[0]!, 3 / 16, tolerance) &&
      nclose(second.positions[1]!, 0, tolerance) &&
      vclose(far.prop.pose(start + 1 / 2).root.position, { x: -15 / 8, y: 0, z: 0 }, tolerance) &&
      nclose(farSecond.positions[0]!, 0, tolerance) &&
      vclose(farSecond.propVelocity, props.velocity, tolerance),
  );

  const last: ISample = plan.at(start + 3 / 4);
  const farLast: ISample = far.at(start + 3 / 4);
  const before: ISample = plan.at(start - 10);
  const replay: ISample = plan.at(start + 1 / 4);
  TestValidator.predicate(
    "the exact pin target carries the patch and remains part of the held closing sample",
    nclose(last.positions[3]!, 9 / 8, tolerance) &&
      nclose(last.velocities[3]!, 0, tolerance) &&
      nclose(farLast.positions[3]!, 9 / 8, tolerance) &&
      farLast.positions[0]! > 0 &&
      plan.indices.length === 3 && plan.indices[2] === 2 &&
      plan.prop.start === start && plan.prop.end === start + 3 / 4 &&
      nclose(before.positions[0]!, 0, tolerance) &&
      nclose(plan.at(start + 1 / 4 - 1e-9).positions[0]!, 0, tolerance) &&
      nclose(plan.at(start + 1 / 4 + 1e-9).positions[0]!, first.positions[0]!, tolerance) &&
      nclose(replay.positions[0]!, first.positions[0]!, tolerance) &&
      vclose(replay.propVelocity, first.propVelocity, tolerance) &&
      nclose(plan.at(start + 10).positions[0]!, last.positions[0]!, tolerance) &&
      vclose(plan.prop.pose(start - 10).root.position, props.from.position, tolerance) &&
      vclose(plan.prop.pose(start + 10).root.position, plan.prop.pose(plan.prop.end).root.position, tolerance),
  );

  const tangent: IPlan = prepare({
    ...props,
    from: { ...props.from, position: { x: -1 / 2, y: 0, z: 0 } },
  });
  TestValidator.predicate(
    "contact is admitted exactly at the entry surface",
    nclose(tangent.at(start).positions[0]!, 0, tolerance),
  );
  refuses(
    { ...props, from: { ...props.from, position: { x: -7 / 16, y: 0, z: 0 } } },
    "$input.from.position",
  );
  const [zero, , third, fourth]: IExchange["pins"] = props.pins;
  refuses(
    {
      ...props,
      pins: [
        zero!,
        [{ particle: 1, position: { x: -3 / 16, y: 0, z: 0 } }, zero![1]!],
        third!,
        fourth!,
      ],
    },
    "$input.pins[1][0].position",
  );
  refuses(
    { ...props, pins: [zero!, [zero![0]!, zero![0]!], third!, fourth!] },
    "$input.pins[1][1].particle",
  );
  const body: IExchange["prop"]["bodies"][number] = props.prop.bodies[0]!;
  for (const mass of [Infinity, Number.MIN_VALUE])
    refuses({ ...props, prop: { ...props.prop, bodies: [{ ...body, body: { ...body.body, mass } }] } }, "$input.prop.bodies[0].body.mass");
  refuses(
    {
      ...props,
      from: { ...props.from, position: { x: Number.MAX_VALUE, y: 0, z: 0 } },
    },
    "$input.from.position",
  );
  refuses({ ...props, start: 2 ** 54 }, "$input.start");
}
