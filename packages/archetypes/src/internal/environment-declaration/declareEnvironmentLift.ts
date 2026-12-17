import type {
  IAutoMovieArchetypeError,
  IAutoMovieEnvironmentLift,
  IAutoMovieEnvironmentLiftStop,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieArchetypeElevator } from "../../architecture/building/AutoMovieArchetypeElevator";
import type { AutoMovieArchetypeEnvironment } from "../../environments/AutoMovieArchetypeEnvironment";
import { ELEVATOR_LEAF } from "../passenger-conveyance/ELEVATOR_LEAF";
import { ELEVATOR_WALL } from "../passenger-conveyance/ELEVATOR_WALL";
import { createElevatorCallPlate } from "../passenger-conveyance/createElevatorCallPlate";
import { createElevatorLandingDoors } from "../passenger-conveyance/createElevatorLandingDoors";
import { createElevatorLiftCar } from "../passenger-conveyance/createElevatorLiftCar";
import { drawElevator } from "../passenger-conveyance/drawElevator";

/**
 * A free-standing lift with the stock car, as a declaration for the environment
 * compiler.
 *
 * The walls, floors and the space around the car are those of
 * `buildLiftEnvironment` of automovie `aae68a6b2c`
 * (`lift-construction/buildLiftEnvironment.ts`): walls and landings as thick as the
 * car's walls, the stated gap on every side of the car, and the landing as wide as
 * the shaft. Its landing doors stand in a frame, which that one left out.
 *
 * @param input The stops, the rest state, the gap, the landing and the car.
 * @param seed Draws what the car leaves free.
 */
export function declareEnvironmentLift(
  input: AutoMovieArchetypeEnvironment.ILiftProps,
  seed?: number,
): IAutoMovieResult<IAutoMovieEnvironmentLift, IAutoMovieArchetypeError, null> {
  const { stops, rest, gap, landingDepth } = input;
  const drawn = drawElevator(input.car ?? {}, seed);
  if (!drawn.success) return drawn;
  const car = createElevatorLiftCar(drawn.value);
  const doors = createElevatorLandingDoors(drawn.value);
  const call = createElevatorCallPlate(drawn.value);
  if (!car.success || !doors.success || !call.success)
    return {
      success: false,
      value: null,
      errors: [car, doors, call].flatMap((model): IAutoMovieArchetypeError[] =>
        model.success ? [] : [...model.errors],
      ),
    };
  const { width, door, callHeight } = drawn.value.values as Readonly<
    Record<AutoMovieArchetypeElevator.Dimension, number>
  >;
  // The car's walls or its open leaves, whichever reach farther to a side.
  const side: number = Math.max(width / 2 + ELEVATOR_WALL, door);
  return {
    success: true,
    value: {
      type: "lift",
      car: {
        model: { type: "compiled", model: car.value },
        entrance: "entrance",
        joints: ["leftDoor", "rightDoor"],
      },
      doors: {
        type: "model",
        model: { type: "compiled", model: doors.value },
        aperture: "entrance",
        joints: ["leftDoor", "rightDoor"],
      },
      wall: ELEVATOR_WALL,
      gap,
      shaft: {
        clearance: gap,
        pit: ELEVATOR_WALL,
        overhead: ELEVATOR_WALL,
        finish: { color: "#9aa1a8" },
      },
      landing: {
        width: 2 * (side + gap + ELEVATOR_WALL),
        // The author counts the depth from the edge at the car, and the
        // declaration from the outer face of the wall.
        depth: landingDepth - ELEVATOR_LEAF - ELEVATOR_WALL,
        thickness: ELEVATOR_WALL,
        finish: { color: "#5d6166" },
      },
      call: {
        model: { type: "compiled", model: call.value },
        press: "call",
        // Midway across the car's +X return: no source places it.
        x: (width + door) / 4,
        y: callHeight,
      },
      stops: Object.entries(stops).map(
        ([id, stop]): IAutoMovieEnvironmentLiftStop => ({
          id,
          at:
            typeof stop === "number"
              ? { type: "local", height: stop }
              : stop.anchor === undefined
                ? { type: "local", height: stop.height }
                : { type: "anchor", anchor: stop.anchor },
        }),
      ),
      rest,
    },
  };
}
