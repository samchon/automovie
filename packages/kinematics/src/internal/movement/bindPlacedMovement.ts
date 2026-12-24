import type {
  IAutoMovieMotionMovementOccurrence,
  IAutoMovieMotionMovementOutput,
  IAutoMovieMotionOccurrence,
  IAutoMoviePerformanceReader,
} from "@automovie/interface";

import { retainedPropsOf } from "../performance/retainedProps";
import { movementFinding } from "./movementFinding";

/** Resolve only already placed entity tracks. A reference never starts another solve. */
export function bindPlacedMovement(
  occurrence: IAutoMovieMotionOccurrence,
  reference: IAutoMovieMotionMovementOccurrence,
  reader?: IAutoMoviePerformanceReader,
): IAutoMovieMotionMovementOutput {
  const { performer, action, output } = reference;
  const rows = reader && retainedPropsOf(reader)?.movements?.(performer);
  const matches = action === undefined
    ? rows
    : rows?.filter((row) => row.action === action);
  const row = matches?.length === 1 ? matches[0] : undefined;
  if (!reader || !row || output !== undefined || row.body.start < reader.interval.start ||
      row.body.end > Math.min(row.stop, reader.interval.end))
    return { type: "movement", occurrence, value: { success: false, value: null,
      errors: [movementFinding(occurrence, "performer", performer,
        "Select one complete placed entity movement with an unnamed output.")] } };
  const { body } = row;
  return {
    type: "movement",
    occurrence,
    value: {
      success: true,
      value: {
        bodies: [
          {
            ...body,
            cycles: body.cycles.map((cycle) => ({ ...cycle })),
            instants: structuredClone(body.instants),
          },
        ],
      },
    },
  };
}
