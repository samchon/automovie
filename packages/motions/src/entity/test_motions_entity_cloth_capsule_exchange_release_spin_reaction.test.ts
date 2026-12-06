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
type ISample = ClothCapsuleExchangeFixture.ISample;
const { fixture, poles, prepare, refuses }: typeof ClothCapsuleExchangeFixture = ClothCapsuleExchangeFixture;

/**
 * Apply a normal reaction after an authored release turn puts the capsule in contact.
 *
 * Scenarios:
 * 1. The first quarter turn brings the capsule surface into the free vertex.
 * 2. The resulting axial impulse adds to the release rate. The displayed
 *    capsule turns a further half revolution at the next fixed key.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the first turn, its projection and the impulse-driven next turn.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the cloth projection, prop center velocity and mounted poles at both steps through the public exchange and entity pose.
 * @evidence contracts/development/testing.md#independent-expectations At the first turned key the segment points along X at z = -3/16 m, so its 1/4 m radius moves the 2 kg particle by 1/16 m in Z. Over 1/4 s the opposite impulse is -1/2 N s, acting at x = 3/8 m relative to the center. This gives 3/16 N m s about +Y. Inertia 3/(32 pi) kg m² raises the rate by 2 pi rad/s, giving 4 pi rad/s and a further pi radians on the next step.
 */
export function test_motions_entity_cloth_capsule_exchange_release_spin_reaction(): void {
  const base: IExchange = fixture();
  const props: IExchange = {
    ...base,
    pins: base.pins.slice(0, 3),
    from: { ...base.from, position: { x: -5 / 8, y: 0, z: -3 / 8 } },
    velocity: { x: 0, y: 0, z: 3 / 4 },
    rotation: {
      axis: { x: 0, y: 1, z: 0 },
      momentOfInertia: 3 / (32 * Math.PI),
      initialAngularVelocity: 2 * Math.PI,
    },
  };
  const plan: IPlan = prepare(props);
  const first: number = props.start + 1 / 4;
  const second: number = props.start + 1 / 2;
  const tolerance: number = 1e-12;
  const [firstA, firstB]: readonly [IAutoMovieVector3, IAutoMovieVector3] = poles(
    plan,
    first,
  );
  const contact: ISample = plan.at(first);
  TestValidator.predicate(
    "the first turned segment projects the free particle and slows the prop",
    vclose(firstA, { x: -7 / 8, y: 0, z: -3 / 16 }, tolerance) &&
      vclose(firstB, { x: 1 / 8, y: 0, z: -3 / 16 }, tolerance) &&
      nclose(contact.positions[0]!, 0, tolerance) &&
      nclose(contact.positions[2]!, 1 / 16, tolerance) &&
      nclose(contact.velocities[2]!, 1 / 4, tolerance) &&
      vclose(contact.propVelocity, { x: 0, y: 0, z: 1 / 2 }, tolerance),
  );
  const [secondA, secondB]: readonly [IAutoMovieVector3, IAutoMovieVector3] = poles(
    plan,
    second,
  );
  const next: IAutoMovieRigidTransform = plan.prop.pose(second).root;
  TestValidator.predicate(
    "the axial impulse adds a quarter turn to the next release-rate quarter turn",
    qclose(next.rotation, { x: 0, y: Math.SQRT1_2, z: 0, w: -Math.SQRT1_2 }, tolerance) &&
      vclose(next.position, { x: -3 / 8, y: 0, z: -5 / 16 }, tolerance) &&
      vclose(secondA, { x: 1 / 8, y: 0, z: -1 / 16 }, tolerance) &&
      vclose(secondB, { x: -7 / 8, y: 0, z: -1 / 16 }, tolerance) &&
      qclose(plan.prop.pose(second - 1e-9).root.rotation, plan.prop.pose(first).root.rotation, tolerance) &&
      nclose(plan.at(second - 1e-9).positions[2]!, 1 / 16, tolerance),
  );
  refuses(
    { ...props, playback: "clear-fixed-axis" },
    "$input.playback",
    "capsule contact projection",
  );
}
