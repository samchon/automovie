import {
  AutoMovieArchetypeCar,
  AutoMovieArchetypeFrame,
  AutoMovieArchetypeRefusal,
  AutoMovieArchetypeRide,
  AutoMovieArchetypeWheelchair,
} from "@automovie/archetypes";
import type {
  IAutoMovieAffordance,
  IAutoMovieTransform,
} from "@automovie/interface";
import { AutoMovieMotionHumanObject } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Narrow ride reads equal the same displayed material frames.
 *
 * Scenarios:
 *
 * 1. A wheelchair carried along a trajectory: its seat and rims on shuffled seeks.
 * 2. A model-only callback is retained, while a narrow callback can avoid it; an
 *    unknown frame is refused.
 * 3. The Human prop adapter retains the projected selected travel.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the selected seat and rim frames, shuffled reads, callback ownership and the prop adapter's projection.
 * @evidence contracts/development/testing.md#behavioral-verification Uses the public ride and motion prop adapters. Compares selected frames with full posed geometry, checks projected travel and counts the use of model-only and narrow callbacks.
 * @evidence contracts/development/testing.md#independent-expectations Composing the measured local material frame with the sampled placement gives the world frame. The authored callbacks provide explicit invocation counts.
 */
export function test_archetypes_vehicles_prepared_ride_frames(): void {
  const trajectory = {
    start: { x: 0, z: 0, heading: 12 },
    cruise: 2,
    startSpeed: 2,
    endSpeed: 2,
    legs: [{ kind: "turn", angle: 32, radius: 14 }],
  } as const;
  const car: ReturnType<typeof AutoMovieArchetypeCar.create> =
    AutoMovieArchetypeCar.create({
      kind: "hatchback",
    });
  const chair: ReturnType<typeof AutoMovieArchetypeWheelchair.create> =
    AutoMovieArchetypeWheelchair.create({
      kind: "selfPropelled",
    });
  const wheeled: AutoMovieArchetypeRide.IRide<
    AutoMovieArchetypeWheelchair.Affordance,
    AutoMovieArchetypeWheelchair.Dimension
  > = AutoMovieArchetypeRide.along(chair, trajectory);
  compare(wheeled, ["seat", "leftRim", "rightRim"]);
  let full: number = 0;
  const supplied: ReturnType<
    typeof AutoMovieArchetypeRide.along<
      AutoMovieArchetypeCar.Affordance,
      AutoMovieArchetypeCar.Dimension
    >
  > = AutoMovieArchetypeRide.along(car, trajectory, (state) => ({
    get archetype(): typeof car {
      ++full;
      return car.articulate({ wheel: 45 });
    },
    placement: state.placement,
    frame: (
      id: AutoMovieArchetypeCar.Affordance,
    ): IAutoMovieTransform | undefined =>
      id === "wheel" ? car.affordance("wheel").frame : undefined,
  }));
  supplied.frame("wheel", 1);
  TestValidator.equals("selected foreign frame avoids full pose", full, 0);
  supplied.frame("frontLeftSpin", 1);
  TestValidator.equals(
    "a model-only frame uses the full foreign pose",
    full,
    1,
  );

  let fault: unknown;
  try {
    wheeled.frame("unknown" as AutoMovieArchetypeWheelchair.Affordance, 1);
  } catch (error) {
    fault = error;
  }
  TestValidator.predicate(
    "an unknown frame is still refused",
    fault instanceof AutoMovieArchetypeRefusal,
  );

  const prop: ReturnType<typeof AutoMovieMotionHumanObject.prop> =
    AutoMovieMotionHumanObject.prop("car", car, {
      at: { x: 0, y: 0, z: 0 },
      yaw: 0,
    });
  TestValidator.equals(
    "a model projection adds no independent provider to the record",
    Object.hasOwn(prop, "articulateSite"),
    false,
  );
  const site: IAutoMovieAffordance | undefined =
    AutoMovieMotionHumanObject.articulateSite({
      ...prop,
    })?.("wheel", { wheel: 45 });
  TestValidator.predicate(
    "the prop narrow adapter reads the displaced wheel",
    site !== undefined &&
      qclose(
        site.frame.rotation,
        car.articulate({ wheel: 45 }).affordance("wheel").frame.rotation,
        1e-12,
      ),
  );
  const external: NonNullable<typeof prop.articulateSite> = () => undefined;
  TestValidator.equals(
    "an explicit callback supersedes the model projection",
    AutoMovieMotionHumanObject.articulateSite({
      ...prop,
      articulateSite: external,
    }),
    external,
  );
  TestValidator.equals(
    "replacing the full provider drops the old projection",
    AutoMovieMotionHumanObject.articulateSite({
      ...prop,
      articulate: (state) => prop.articulate!(state),
    }),
    undefined,
  );
}

/** Compare a narrow world read with the frame composed from the full model. */
function compare<I extends string, D extends string>(
  ride: AutoMovieArchetypeRide.IRide<I, D>,
  ids: readonly I[],
): void {
  for (const seconds of [1.7, 0.12, 2.61, -1, 0.12, ride.duration + 1]) {
    const full: AutoMovieArchetypeRide.ISample<I, D> = ride.at(seconds);
    for (const id of ids) {
      const selected: IAutoMovieTransform = ride.frame(id, seconds);
      const expected: IAutoMovieTransform = AutoMovieArchetypeFrame.compose(
        full.placement,
        full.archetype.affordance(id).frame,
      );
      TestValidator.predicate(
        `narrow ${id} at ${seconds}`,
        vclose(selected.translation, expected.translation, 1e-12) &&
          qclose(selected.rotation, expected.rotation, 1e-12),
      );
    }
  }
}
