import type {
  IAutoMovieCompilerLocation,
  IAutoMovieEnvironmentLift,
  IAutoMovieEnvironmentLiftStop,
} from "@automovie/interface";

import type { AutoMovieArchetypeEnvironment } from "../../environments/AutoMovieArchetypeEnvironment";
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
  location: IAutoMovieCompilerLocation,
  input: AutoMovieArchetypeEnvironment.ILiftProps,
  seed: number,
): IAutoMovieEnvironmentLift {
  const { stops, rest, gap, landingDepth } = input;
  const params = { ...input.car, location };
  const draw = drawElevator(params, seed);
  return {
    type: "lift",
    car: {
      model: createElevatorLiftCar(params, draw),
      entrance: "entrance",
      joints: ["leftDoor", "rightDoor"],
    },
    doors: {
      type: "model",
      model: createElevatorLandingDoors(params, draw),
      aperture: "entrance",
      joints: ["leftDoor", "rightDoor"],
    },
    wall: params.wall,
    gap,
    shaft: {
      clearance: gap,
      pit: params.wall,
      overhead: params.wall,
      finish: { color: "#9aa1a8", metallic: 0, roughness: 0.8 },
    },
    landing: {
      depth: landingDepth,
      thickness: params.wall,
      finish: { color: "#5d6166", metallic: 0, roughness: 0.8 },
    },
    call: {
      model: createElevatorCallPlate(params, draw),
      press: "call",
      y: { dimension: "callHeight" },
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
  };
}
