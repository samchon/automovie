import type { AutoMovieArchetypeBoat } from "../../../models/vehicles/water/AutoMovieArchetypeBoat";
import type { IBoatForm } from "../../watercraft-geometry/IBoatForm";
import { product } from "../mechanism/product";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { minus } from "../mechanism/minus";
import { plus } from "../mechanism/plus";
import { times } from "../mechanism/times";
import type { IBoatSeat } from "./IBoatSeat";

/**
 * The seats of a boat's crew by the way that it moves the boat.
 *
 * @param count How many thwarts a crew with sweeps has.
 */
export function boatSeats(
  rowing: IBoatForm["rowing"],
  count: number,
  size: Readonly<Record<AutoMovieArchetypeBoat.PartDimension, PartMeasure>>,
): readonly IBoatSeat[] {
  switch (rowing) {
    case "paddles":
      return [
        { name: "thwart0", edge: size.bowSeatAhead, faces: "bow" },
        { name: "thwart1", edge: times(-1, size.sternSeatAstern), faces: "bow" },
      ];
    case "sweeps":
      // Whole rooms apart, as many ahead of the middle as astern of it.
      return [{
        name: "thwart{bench}",
        edge: minus(
          product(minus({ dimension: "{bench}" }, times(0.5, minus(count, 1))), size.thwartRoom),
          times(0.5, size.thwartDepth),
        ),
        faces: "stern",
        works: "{bench}",
      }];
    case "sculls":
      return [
        // The oarlocks stand amidships.
        { name: "thwart0", edge: size.lockAft, faces: "stern", works: "" },
        { name: "thwart1", edge: plus(size.lockAft, size.forwardThwart), faces: "stern" },
        {
          name: "sternSeat",
          edge: plus(times(-0.5, size.length), size.sternThwart),
          faces: "bow",
        },
      ];
  }
}
