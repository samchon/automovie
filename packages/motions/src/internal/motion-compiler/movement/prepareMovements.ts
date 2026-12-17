import type {
  IAutoMovieMotionMoved,
  IAutoMovieMotionMovement,
} from "@automovie/interface";

import type { MovementResult } from "./MovementResult";
import type { PrepareMovement } from "./PrepareMovement";
import { locateMovementFindings } from "./locateMovementFindings";
import { prepareEntityMovement } from "./prepareEntityMovement";
import { refuseMovement } from "./refuseMovement";

/**
 * Prepare the movements of one compiled program.
 *
 * Every kind of movement has its own service. A movement that starts from
 * another names it, and one object named twice is prepared once.
 *
 * @returns The service: a movement and its declared path give everything the
 *   movement shows, or its findings with whatever still plays.
 */
export function prepareMovements(): PrepareMovement {
  const prepared: Map<
    IAutoMovieMotionMovement,
    MovementResult<IAutoMovieMotionMoved>
  > = new Map();
  return prepare;

  function prepare(
    movement: IAutoMovieMotionMovement,
    path: string,
  ): MovementResult<IAutoMovieMotionMoved> {
    let result: MovementResult<IAutoMovieMotionMoved> | undefined =
      prepared.get(movement);
    if (result === undefined) {
      result = serve(movement);
      prepared.set(movement, result);
    }
    return locateMovementFindings(result, path);
  }

  function serve(
    movement: IAutoMovieMotionMovement,
  ): MovementResult<IAutoMovieMotionMoved> {
    switch (movement.type) {
      case "entity":
        return prepareEntityMovement(movement, prepare);
      default:
        return refuseMovement(
          {
            kind: "type",
            path: "$input.type",
            value: movement.type,
            expected: "a movement the compiler has a service for",
            reason: `The compiler has no service for a ${movement.type} movement yet.`,
            fix: "Declare a movement the compiler serves.",
          },
          null,
        );
    }
  }
}
