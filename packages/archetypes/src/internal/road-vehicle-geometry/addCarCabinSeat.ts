import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieAffordance,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeCar } from "../../vehicles/land/AutoMovieArchetypeCar";
import { UP } from "../world-axes/UP";
import { CAR_RECIPE_BACK_DEPTH } from "./CAR_RECIPE_BACK_DEPTH";
import { CAR_RECIPE_BACK_HEIGHT } from "./CAR_RECIPE_BACK_HEIGHT";
import { CAR_RECIPE_BACK_OFFSET } from "./CAR_RECIPE_BACK_OFFSET";
import { CAR_SEAT_CLOTH } from "./CAR_SEAT_CLOTH";
import type { CarEmission } from "./CarEmission";
import type { ICarBodyLayout } from "./ICarBodyLayout";

/**
 * Add one seat: a cushion and a back, its `seat` affordance on the cushion's
 * front edge facing forward, and the back's reclining hinge where `recline` is
 * positive.
 *
 * @param builder The car under construction.
 * @param l The layout.
 * @param id The seat's affordance id.
 * @param name Its name in part ids.
 * @param reference The middle of the cushion's surface under the seating
 *   reference point, which lies 0.1 m ahead of the back.
 * @param width The cushion's width.
 * @param footrests The affordances its sitter's feet rest on
 *   (`IAutoMovieAffordance.footrests`); the nearest pedal's when absent.
 * @param handholds The affordances its sitter's hands hold getting in and
 *   seated (`IAutoMovieAffordance.handholds`); none when absent.
 */
export function addCarCabinSeat(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeCar.Affordance,
    AutoMovieArchetypeCar.Dimension
  >,
  l: Pick<ICarBodyLayout, "d">,
  id: "driverSeat" | "passengerSeat" | "rearSeat",
  name: string,
  reference: IAutoMovieVector3,
  width: number,
  footrests?: IAutoMovieAffordance["footrests"],
  handholds?: IAutoMovieAffordance["handholds"],
  emission: CarEmission = "both",
): void {
  const parts: typeof builder | undefined = emission === "contacts"
    ? undefined
    : builder;
  const contacts: typeof builder | undefined = emission === "parts"
    ? undefined
    : builder;
  const depth: number = 0.48;
  const rear: number = reference.z - CAR_RECIPE_BACK_OFFSET;
  parts?.box(
    `cushion-${name}`,
    AutoMovieCoreVector3.create(width, 0.12, depth),
    AutoMovieCoreVector3.create(
      reference.x,
      reference.y - 0.06,
      rear + depth / 2,
    ),
    { color: CAR_SEAT_CLOTH, density: 0.2 },
  );
  parts?.box(
    `backrest-${name}`,
    AutoMovieCoreVector3.create(
      width,
      CAR_RECIPE_BACK_HEIGHT,
      CAR_RECIPE_BACK_DEPTH,
    ),
    AutoMovieCoreVector3.create(
      reference.x,
      reference.y + CAR_RECIPE_BACK_HEIGHT / 2,
      rear - CAR_RECIPE_BACK_DEPTH / 2,
    ),
    { color: CAR_SEAT_CLOTH, density: 0.2 },
  );
  contacts?.affordance({
    id,
    kind: "seat",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieCoreVector3.create(reference.x, reference.y, rear + depth),
    ),
    extent: null,
    depth,
    width,
    back: CAR_RECIPE_BACK_HEIGHT,
    ...(footrests === undefined ? {} : { footrests }),
    ...(handholds === undefined ? {} : { handholds }),
  });

  // A back whose recline is 0 does not recline, so it has no hinge: a hinge's travel must be positive.
  if (contacts !== undefined && l.d.recline! > 0)
    contacts.affordance({
      id: `${id}Back`,
      kind: "hinge",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieCoreVector3.create(reference.x, reference.y, rear),
        AutoMovieCoreVector3.create(-1, 0, 0),
        UP,
      ),
      extent: null,
      travel: l.d.recline!,
      parts: [`backrest-${name}`],
    });
}
