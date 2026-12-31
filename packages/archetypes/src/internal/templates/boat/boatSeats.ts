import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import type { BoatPartDimension } from "./BoatPartDimension";
import type { E } from "./E";
import type { IBoatForm } from "./IBoatForm";
import type { IBoatSeat } from "./IBoatSeat";
import { diff } from "./diff";
import { half } from "./half";
import { neg } from "./neg";
import { prod } from "./prod";
import { sum } from "./sum";

/** Seat stations by rowing arrangement. */
export function boatSeats(
  rowing: IBoatForm["rowing"],
  count: number,
  size: Readonly<Record<BoatPartDimension, E>>,
): readonly IBoatSeat[] {
  switch (rowing) {
    case "paddles":
      return [
        { name: "thwart0", edge: size.bowSeatAhead, faces: "bow" },
        { name: "thwart1", edge: neg(size.sternSeatAstern), faces: "bow" },
      ];
    case "sweeps":
      return [
        {
          name: "thwart{bench}",
          edge: diff(
            prod(diff(AutoMovieArchetypeMeasure.quantity("{bench}"), prod(0.5, diff(count, 1))), size.thwartRoom),
            half(size.thwartDepth),
          ),
          faces: "stern",
          works: "{bench}",
        },
      ];
    case "sculls":
      return [
        { name: "thwart0", edge: size.lockAft, faces: "stern", works: "" },
        { name: "thwart1", edge: sum(size.lockAft, size.forwardThwart), faces: "stern" },
        { name: "sternSeat", edge: sum(prod(-0.5, size.length), size.sternThwart), faces: "bow" },
      ];
  }
}
