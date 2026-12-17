import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeCar } from "../../vehicles/land/AutoMovieArchetypeCar";
import { CAR_BRIGHT_METAL } from "./CAR_BRIGHT_METAL";
import { CAR_RECIPE_HUB_PROJECTION } from "./CAR_RECIPE_HUB_PROJECTION";
import { CAR_TYRE_RUBBER } from "./CAR_TYRE_RUBBER";
import { CAR_WHEEL_SOURCE } from "./CAR_WHEEL_SOURCE";
import type { ICarBodyLayout } from "./ICarBodyLayout";
import type { ICarWheelFacts } from "./ICarWheelFacts";
import { demandCarWheelCentre } from "./demandCarWheelCentre";
import { demandCarWheelContact } from "./demandCarWheelContact";

/**
 * The road wheels: each on a `knob` that spins it about its axle, the front
 * pair's knobs riding their steering, which follows the steering wheel by its
 * Ackermann angle (`AutoMovieArchetypeCar.ackermann`). Every knob-and-steering
 * chain rides its wheel's vertical suspension `slider` on the chassis, bounded
 * by the drawn `bumpTravel` and `droopTravel`, so a wheel bumps or droops
 * without moving the chassis.
 *
 * @param builder The car under construction.
 * @param l The layout.
 * @param facts Wheel layout already demanded for this draw, extended in place.
 */
export function wheelsCarBody(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeCar.Affordance,
    AutoMovieArchetypeCar.Dimension
  >,
  l: Pick<ICarBodyLayout, "d" | "half">,
  facts: ICarWheelFacts = {},
  emitContacts: boolean = true,
): void {
  const cap: number = 0.01;
  const outside: number = l.half + CAR_RECIPE_HUB_PROJECTION;
  for (const { station, contacts } of CAR_WHEEL_SOURCE) {
    const { name, side: x } = station;
    const { y: radius, z }: IAutoMovieVector3 = demandCarWheelCentre(
      l.d,
      facts,
      station,
    );
    builder.rod(
      `wheel-${name}`,
      radius,
      AutoMovieCoreVector3.create(x * (l.half - 0.18), radius, z),
      AutoMovieCoreVector3.create(x * (outside - cap), radius, z),
      { color: CAR_TYRE_RUBBER, surface: "rubber" },
    );
    builder.box(
      `hub-${name}`,
      AutoMovieCoreVector3.create(cap, radius * 1.6, 0.05),
      AutoMovieCoreVector3.create(x * (outside - cap / 2), radius, z),
      { color: CAR_BRIGHT_METAL },
    );
    if (!emitContacts) continue;
    for (const id of contacts)
      builder.affordance(demandCarWheelContact(l.d, facts, station, id, false));
  }
}
