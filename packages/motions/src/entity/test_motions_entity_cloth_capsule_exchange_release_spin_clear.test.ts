import type {
  IAutoMovieIndexedSoftCloth,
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
 * Release a clear capsule with a signed rate about a world axis.
 *
 * Scenarios:
 * 1. The opening key keeps the supplied root and mounted poles. A negative
 *    rate turns the posed capsule on later keys around its authored center.
 * 2. The prop and cloth hold between keys and after the closing key.
 * 3. The release step refuses overflow, and clear translation refuses rotation.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Identifies the world axis, authored pivot, held reads and located refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Authors the signed rate through capsuleExchange and reads the mounted poles through the public entity pose at release, later keys and off-grid seconds.
 * @evidence contracts/development/testing.md#independent-expectations At -2 pi radians per second a quarter-second step turns -90 degrees about world Y. The two opening poles are -5/8 and 3/8 m in Z relative to the authored center. They become those offsets along negative X after the first step, and along negative Z after the second. The center advances 3/16 m in X on each key.
 */
export function test_motions_entity_cloth_capsule_exchange_release_spin_clear(): void {
  const base: IExchange = fixture();
  const body: IExchange["prop"]["bodies"][number] = base.prop.bodies[0]!;
  const rotation: NonNullable<IExchange["rotation"]> = {
    axis: { x: 0, y: 2, z: 0 },
    momentOfInertia: 1,
    initialAngularVelocity: -2 * Math.PI,
  };
  const props: IExchange = {
    ...base,
    pins: base.pins.slice(0, 3),
    prop: {
      ...base.prop,
      bodies: [
        {
          ...body,
          body: { ...body.body, centerOfMass: { x: 1 / 8, y: 0, z: 1 / 8 } },
        },
      ],
    },
    from: {
      position: { x: -9 / 4, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
    },
    rotation,
  };
  const { start }: IExchange = props;
  const first: number = start + 1 / 4;
  const last: number = start + 1 / 2;
  const tolerance: number = 1e-12;
  const plan: IPlan = prepare(props);
  const finalRoot: IAutoMovieRigidTransform = plan.prop.pose(last).root;
  const [lastA, lastB]: readonly [IAutoMovieVector3, IAutoMovieVector3] =
    poles(plan, last + 1);
  TestValidator.predicate(
    "the clear capsule keeps its rate and reaches the held half turn",
    plan.prop.start === start && plan.prop.end === last &&
      vclose(finalRoot.position, { x: -15 / 8, y: 0, z: 1 / 4 }, tolerance) &&
      vclose(lastA, { x: -15 / 8, y: 1 / 4, z: 3 / 4 }, tolerance) &&
      vclose(lastB, { x: -15 / 8, y: 1 / 4, z: -1 / 4 }, tolerance) &&
      vclose(plan.at(last + 1).propVelocity, props.velocity, tolerance),
  );

  for (const t of [start, start + 1 / 8, start - 1]) {
    const root: IAutoMovieRigidTransform = plan.prop.pose(t).root;
    const [a, b]: readonly [IAutoMovieVector3, IAutoMovieVector3] = poles(
      plan,
      t,
    );
    TestValidator.predicate(
      "the release root, poles and free particle hold until the first key",
      vclose(root.position, props.from.position, tolerance) &&
        qclose(root.rotation, props.from.rotation, tolerance) &&
        vclose(a, { x: -9 / 4, y: 1 / 4, z: -1 / 2 }, tolerance) &&
        vclose(b, { x: -9 / 4, y: 1 / 4, z: 1 / 2 }, tolerance) &&
        nclose(plan.at(t).positions[0]!, 0, tolerance) &&
        vclose(plan.at(t).propVelocity, props.velocity, tolerance),
    );
  }
  for (const t of [first, last - 1e-9]) {
    const root: IAutoMovieRigidTransform = plan.prop.pose(t).root;
    const [a, b]: readonly [IAutoMovieVector3, IAutoMovieVector3] = poles(
      plan,
      t,
    );
    TestValidator.predicate(
      "a quarter turn about the world axis holds around the translated center",
      vclose(root.position, { x: -31 / 16, y: 0, z: 1 / 8 }, tolerance) &&
        qclose(root.rotation, { x: -1 / 2, y: -1 / 2, z: 1 / 2, w: 1 / 2 }, tolerance) &&
        vclose(a, { x: -23 / 16, y: 1 / 4, z: 1 / 8 }, tolerance) &&
        vclose(b, { x: -39 / 16, y: 1 / 4, z: 1 / 8 }, tolerance) &&
        nclose(plan.at(t).positions[0]!, 0, tolerance),
    );
  }

  const longStep: IAutoMovieIndexedSoftCloth = {
    ...props.domain,
    solver: {
      ...props.domain.solver,
      fixedStepDuration: 2,
      referenceSpeed: 1 / 4,
    },
  };
  refuses(
    {
      ...props,
      domain: longStep,
      rotation: { ...rotation, initialAngularVelocity: Number.MAX_VALUE },
    },
    "$input.rotation.initialAngularVelocity",
  );
  refuses({ ...props, playback: "clear-translation" }, "$input.playback");
}
