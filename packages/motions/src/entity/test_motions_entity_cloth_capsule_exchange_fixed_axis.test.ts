import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../test/src/features/internal/nclose";
import { qclose } from "../../../../test/src/features/internal/qclose";
import { vclose } from "../../../../test/src/features/internal/vclose";
import {
  ClothCapsuleExchangeFixture,
} from "../../../../test/src/support/motions/entity/internal/ClothCapsuleExchangeFixture";

type IExchange = ClothCapsuleExchangeFixture.IExchange;
type IPlan = ClothCapsuleExchangeFixture.IPlan;
const { fixture, poles, prepare, refuses }: typeof ClothCapsuleExchangeFixture = ClothCapsuleExchangeFixture;

/**
 * Drive a displayed capsule's fixed-axis rotation from the cloth impulse.
 *
 * Scenarios:
 * 1. An off-center normal impulse changes the next root attitude and rotates
 *    the mounted capsule's two poles around its translating midpoint.
 * 2. A future pin intersects only the rotated boundary. A longitudinal axis,
 *    an authored center aligned with the impulse, or no contact yields no turn.
 *    A partly offset center halves the moment and determines the rotation pivot.
 * 3. An invalid axis, inertia, or angular step causes a located refusal.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Identifies the turn, the displayed poles, the pin intersection, the zero moments and the refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the coupled cloth and the posed capsule entity at its public film keys, then admits a pin against the original placement and refuses it against the rotated placement.
 * @evidence contracts/development/testing.md#independent-expectations A -1/2 N s impulse acts at z = 1/4 m, giving -1/8 N m s about +Y. Inertia 1/(16 pi) kg m² and a 1/4 s step give the next placement a -pi/2 turn. Shifting the pivot by 1/8 m toward the contact halves this angle.
 */
export function test_motions_entity_cloth_capsule_exchange_fixed_axis(): void {
  const fixtureProps: IExchange = fixture();
  const props: IExchange = {
    ...fixtureProps,
    domain: { ...fixtureProps.domain, rest: [0, 0, 1 / 4, 1, 0, 0, 1, 0, 1] },
    rotation: {
      axis: { x: 0, y: 2, z: 0 },
      momentOfInertia: 1 / (16 * Math.PI),
    },
  };
  const tolerance: number = 1e-12;
  const first: number = props.start + 1 / 4;
  const second: number = props.start + 1 / 2;
  const plan: IPlan = prepare(props);
  const firstRoot: IAutoMovieRigidTransform = plan.prop.pose(first).root;
  const secondRoot: IAutoMovieRigidTransform = plan.prop.pose(second).root;
  const [a, b]: readonly [IAutoMovieVector3, IAutoMovieVector3] = poles(
    plan,
    second,
  );
  TestValidator.predicate(
    "the impulse first changes velocity, then rotates the offset poles about the translating midpoint",
    nclose(plan.at(first).positions[0]!, 1 / 16, tolerance) &&
      nclose(plan.at(first).positions[2]!, 1 / 4, tolerance) &&
      vclose(plan.at(first).propVelocity, { x: 1 / 2, y: 0, z: 0 }, tolerance) &&
      vclose(firstRoot.position, { x: -7 / 16, y: 0, z: 0 }, tolerance) &&
      qclose(firstRoot.rotation, props.from.rotation, tolerance) &&
      qclose(plan.prop.pose(second - 1e-9).root.rotation, props.from.rotation, tolerance) &&
      qclose(secondRoot.rotation, { x: 0, y: -Math.SQRT1_2, z: 0, w: Math.SQRT1_2 }, tolerance) &&
      vclose(secondRoot.position, { x: -1 / 16, y: 0, z: -1 / 4 }, tolerance) &&
      vclose(a, { x: 7 / 16, y: 0, z: 0 }, tolerance) &&
      vclose(b, { x: -9 / 16, y: 0, z: 0 }, tolerance),
  );

  const [zero, one, two, three]: IExchange["pins"] = props.pins;
  const rotatedPin: IExchange["pins"] = [
    zero!,
    one!,
    [{ particle: 1, position: { x: 1 / 4, y: 0, z: 0 } }, two![1]!],
    three!,
  ];
  const linear: IPlan = prepare({
    ...props,
    pins: rotatedPin,
    rotation: undefined,
  });
  refuses({ ...props, pins: rotatedPin }, "$input.pins[2][0].position");
  const option: NonNullable<IExchange["rotation"]> = props.rotation!;
  const longitudinal: IPlan = prepare({
    ...props,
    rotation: { ...option, axis: { x: 0, y: 0, z: 1 } },
  });
  const body: IExchange["prop"]["bodies"][number] = props.prop.bodies[0]!;
  const alignedCenter: IPlan = prepare({
    ...props,
    prop: {
      ...props.prop,
      bodies: [
        {
          ...body,
          body: { ...body.body, centerOfMass: { x: 1 / 8, y: 0, z: 1 / 4 } },
        },
      ],
    },
  });
  const offsetCenter: IPlan = prepare({
    ...props,
    prop: {
      ...props.prop,
      bodies: [
        {
          ...body,
          body: { ...body.body, centerOfMass: { x: 1 / 8, y: 0, z: 1 / 8 } },
        },
      ],
    },
  });
  const offsetRoot: IAutoMovieRigidTransform = offsetCenter.prop.pose(
    second,
  ).root;
  TestValidator.predicate(
    "an authored center both halves the angular impulse and fixes the rotation pivot",
    qclose(offsetRoot.rotation, { x: 0, y: -Math.sin(Math.PI / 8), z: 0, w: Math.cos(Math.PI / 8) }, tolerance) &&
      vclose(offsetRoot.position, { x: -1 / 16 - Math.SQRT1_2 / 8, y: 0, z: 1 / 8 - 3 * Math.SQRT1_2 / 8 }, tolerance),
  );
  const far: IPlan = prepare({
    ...props,
    from: { ...props.from, position: { x: -9 / 4, y: 0, z: 0 } },
  });
  for (const held of [linear, longitudinal, alignedCenter])
    TestValidator.predicate(
      "without an axial moment, the impulse still gives the same linear displacement",
      vclose(held.prop.pose(second).root.position, { x: -5 / 16, y: 0, z: 0 }, tolerance) &&
        qclose(held.prop.pose(second).root.rotation, props.from.rotation, tolerance) &&
        vclose(held.at(first).propVelocity, plan.at(first).propVelocity, tolerance),
    );
  TestValidator.predicate(
    "a capsule outside contact preserves its initial velocity and attitude",
    vclose(far.prop.pose(second).root.position, { x: -15 / 8, y: 0, z: 0 }, tolerance) &&
      qclose(far.prop.pose(second).root.rotation, props.from.rotation, tolerance) &&
      vclose(far.at(second).propVelocity, props.velocity, tolerance),
  );
  for (const axis of [{ x: 0, y: 0, z: 0 }, { x: 0, y: Infinity, z: 0 }])
    refuses({ ...props, rotation: { ...option, axis } }, "$input.rotation.axis");
  for (const momentOfInertia of [0, -1, Infinity, Number.MIN_VALUE])
    refuses({ ...props, rotation: { ...option, momentOfInertia } }, "$input.rotation.momentOfInertia");
}
