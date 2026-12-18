import { AutoMovieCoreCompiledModel } from "@automovie/core";
import type {
  IAutoMovieAffordance,
  IAutoMovieArchetypeError,
  IAutoMovieVehicle,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { createArchetypeError } from "../seeded-parameters/createArchetypeError";
import type { ICartAxleWheels } from "../wheeled-carriages/ICartAxleWheels";

/**
 * Read a drawn carrier's coupling, its axles and the wheels on them from its
 * contact sites. A carrier without a coupling reports that site.
 */
export function towedCartArchetype(
  cart: AutoMovieArchetype<AutoMovieArchetypeCart.Affordance, AutoMovieArchetypeCart.Dimension>,
): AutoMovieArchetype.IAdmission<IAutoMovieVehicle.ITowed<AutoMovieArchetypeCart.Affordance>> {
  const hitch: AutoMovieArchetype.IAdmission<IAutoMovieAffordance> = cart.affordanceResult("coupling");
  const steering: IAutoMovieAffordance | undefined = cart.affordances.find(
    (site: IAutoMovieAffordance): boolean => site.id === "frontAxle",
  );
  const spins: readonly AutoMovieArchetypeCart.Affordance[] =
    steering === undefined
      ? ["leftSpin", "rightSpin"]
      : ["rearLeftSpin", "rearRightSpin", "frontLeftSpin", "frontRightSpin"];
  // A missing wheel is reported beside a missing coupling.
  const missing: IAutoMovieArchetypeError[] = [
    hitch,
    ...spins.map((id) => cart.affordanceResult(id)),
  ].flatMap((read) => (read.success ? [] : read.errors));
  if (!hitch.success || missing.length !== 0)
    return { success: false, value: null, errors: missing };
  const coupling: IAutoMovieVector3 = { ...hitch.value.frame.translation };
  const front =
    steering === undefined
      ? undefined
      : axle("frontLeftSpin", "frontRightSpin", steering);
  const rear =
    steering === undefined
      ? axle("leftSpin", "rightSpin")
      : axle("rearLeftSpin", "rearRightSpin");
  if (!rear.success || front?.success === false)
    return {
      success: false,
      value: null,
      errors: [
        ...(front?.success === false ? front.errors : []),
        ...(rear.success ? [] : rear.errors),
      ],
    };
  if (steering === undefined)
    return { success: true, value: { type: "towed", coupling, ...rear.value } };
  const lock: number | undefined = steering.travel;
  if (lock === undefined || !(lock > 0))
    return {
      success: false,
      value: null,
      errors: [
        createArchetypeError({
          kind: "articulation",
          axis: "frontAxle",
          path: "frontAxle.travel",
          archetype: cart.archetype,
          value: lock,
          reason: "The front axle declares no positive steering lock",
          fix: "give the steering articulation its measured travel in degrees",
        }),
      ],
    };
  const pitched: boolean = cart.affordances.some(
    (site: IAutoMovieAffordance): boolean => site.id === "drawbarPitch",
  );
  return {
    success: true,
    value: {
      type: "towed",
      coupling,
      ...rear.value,
      front: {
        pivot: { ...steering.frame.translation },
        turn: "frontAxle",
        lock,
        ...(pitched ? { pitch: "drawbarPitch" as const } : {}),
        wheels: front!.value!.wheels,
      },
    },
  };

  /** The axle's middle and its two wheels, which stand on the floor. */
  function axle(
    left: AutoMovieArchetypeCart.Affordance,
    right: AutoMovieArchetypeCart.Affordance,
    pivot?: IAutoMovieAffordance,
  ): AutoMovieArchetype.IAdmission<ICartAxleWheels> {
    const read = AutoMovieCoreCompiledModel.axle(
      cart.archetype,
      cart.affordance(left),
      cart.affordance(right),
      pivot,
    );
    if (!read.success) return { success: false, value: null, errors: read.errors };
    const radius: number = read.value.y;
    return {
      success: true,
      value: {
        axle: read.value,
        wheels: [
          { spin: left, radius },
          { spin: right, radius },
        ],
      },
    };
  }
}
