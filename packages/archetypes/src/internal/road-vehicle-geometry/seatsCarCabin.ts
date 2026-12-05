import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieAffordance, IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeCar } from "../../vehicles/AutoMovieArchetypeCar";
import type { ICarBodyLayout } from "./ICarBodyLayout";
import { CAR_RECIPE_REAR_DOOR } from "./CAR_RECIPE_REAR_DOOR";
import { CAR_RECIPE_REAR_SGRP } from "./CAR_RECIPE_REAR_SGRP";

/**
 * The seats: the front pair and, except in a van, the rear bench, each with
 * its back on a reclining hinge.
 * Parameter builder: The car under construction.
 * Parameter l: The layout.
 */
export function seatsCarCabin(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeCar.Affordance,
    AutoMovieArchetypeCar.Dimension
  >,
  l: ICarBodyLayout,
): void {
  const reference: IAutoMovieVector3 = l.reference;
  seat(
    builder,
    l,
    "driverSeat",
    "driver",
    AutoMovieEngineVector3.create(reference.x, l.surface, reference.z),
    0.5,
    { left: "driverLeftRest", right: "accelerator" },
    { right: "rightSteeringGrip" },
  );
  seat(
    builder,
    l,
    "passengerSeat",
    "passenger",
    AutoMovieEngineVector3.create(-reference.x, l.surface, reference.z),
    0.5,
    { left: "passengerLeftRest", right: "passengerRightRest" },
  );
  if (l.kind !== "van")
    seat(
      builder,
      l,
      "rearSeat",
      "rear",
      AutoMovieEngineVector3.create(
        0,
        l.surface,
        l.door - CAR_RECIPE_REAR_DOOR + CAR_RECIPE_REAR_SGRP,
      ),
      l.d.width! - 0.3,
    );
}

/**
 * A seat's colour.
 */
const CLOTH: string = "#6f7f93";

/**
 * Add one seat: a cushion and a back, its `seat` affordance on the cushion's
 * front edge facing forward, and the back's reclining hinge where `recline` is
 * positive.
 * Parameter builder: The car under construction.
 * Parameter l: The layout.
 * Parameter id: The seat's affordance id.
 * Parameter name: Its name in part ids.
 * Parameter reference: The middle of the cushion's surface under the seating
 * reference point, which lies 0.1 m ahead of the back.
 * Parameter width: The cushion's width.
 * Parameter footrests: The affordances its sitter's feet rest on
 * (`IAutoMovieAffordance.footrests`); the nearest pedal's when absent.
 * Parameter handholds: The affordances its sitter's hands hold getting in and
 * seated (`IAutoMovieAffordance.handholds`); none when absent.
 */
function seat(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeCar.Affordance,
    AutoMovieArchetypeCar.Dimension
  >,
  l: ICarBodyLayout,
  id: "driverSeat" | "passengerSeat" | "rearSeat",
  name: string,
  reference: IAutoMovieVector3,
  width: number,
  footrests?: IAutoMovieAffordance["footrests"],
  handholds?: IAutoMovieAffordance["handholds"],
): void {
  const depth: number = 0.48;
  const rear: number = reference.z - 0.1;
  builder.box(
    `cushion-${name}`,
    AutoMovieEngineVector3.create(width, 0.12, depth),
    AutoMovieEngineVector3.create(
      reference.x,
      reference.y - 0.06,
      rear + depth / 2,
    ),
    { color: CLOTH, density: 0.2 },
  );
  builder.box(
    `backrest-${name}`,
    AutoMovieEngineVector3.create(width, 0.6, 0.1),
    AutoMovieEngineVector3.create(reference.x, reference.y + 0.3, rear - 0.05),
    { color: CLOTH, density: 0.2 },
  );
  builder.affordance({
    id,
    kind: "seat",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(reference.x, reference.y, rear + depth),
    ),
    extent: null,
    depth,
    width,
    back: 0.6,
    ...(footrests === undefined ? {} : { footrests }),
    ...(handholds === undefined ? {} : { handholds }),
  });

  // A back whose recline is 0 does not recline, so it has no hinge: a hinge's travel must be positive.
  if (l.d.recline! > 0)
    builder.affordance({
      id: `${id}Back`,
      kind: "hinge",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(reference.x, reference.y, rear),
        AutoMovieEngineVector3.create(-1, 0, 0),
        AutoMovieEngineVector3.create(0, 1, 0),
      ),
      extent: null,
      travel: l.d.recline!,
      parts: [`backrest-${name}`],
    });
}
