import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanPropReader,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../../law/AutoMovieMotionHumanRefusal";

/**
 * The id of a carrier's one `seat` affordance, which a seat naming no point
 * sits on. A carrier with none has no receiving face; one with several refuses,
 * since the seat must then name which one it takes.
 */
export function seatAffordance(
  reader: IAutoMovieMotionHumanPropReader,
): string | undefined {
  const seats: readonly IAutoMovieAffordance[] = (
    reader.prop.affordances ?? []
  ).filter((affordance: IAutoMovieAffordance): boolean => affordance.kind === "seat");
  if (seats.length <= 1) return seats[0]?.id;
  throw new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis: "seat.point",
    value: undefined,
    feasible: {
      kind: "alternatives",
      values: seats.map((affordance: IAutoMovieAffordance): string => affordance.id),
    },
    reason: `the carrier "${reader.prop.subject}" declares ${seats.length} seats and the seat names none of them`,
    fix: "name the seat's point on its carrier",
  });
}
