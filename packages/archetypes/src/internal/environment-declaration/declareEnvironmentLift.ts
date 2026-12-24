import type {
  IAutoMovieCompilerLocation,
  IAutoMovieEnvironmentCarrier,
  IAutoMovieEnvironmentCarrierStop,
  IAutoMovieEnvironmentModelSource,
} from "@automovie/interface";

import type { AutoMovieArchetypeEnvironment } from "../../environments/AutoMovieArchetypeEnvironment";
import { createElevatorCallPlate } from "../passenger-conveyance/createElevatorCallPlate";
import { createElevatorLandingDoors } from "../passenger-conveyance/createElevatorLandingDoors";
import { createElevatorLiftCar } from "../passenger-conveyance/createElevatorLiftCar";
import { drawElevator } from "../passenger-conveyance/drawElevator";
import { shareModels } from "./shareModels";

/**
 * A free-standing lift with the stock car: a carrier on an upright line with a shaft
 * around it.
 *
 * The car keeps the stated gap on every side, and the landing is as wide as the
 * shaft. Where the author states none, walls, pit, overhead and landings are as thick
 * as the car's walls.
 *
 * @param input The stops, the rest state, the gap, the landing and the car.
 * @param seed Draws what the car leaves free.
 */
export function declareEnvironmentLift(
  location: IAutoMovieCompilerLocation | undefined,
  input: AutoMovieArchetypeEnvironment.ILiftProps,
  seed: number,
): IAutoMovieEnvironmentCarrier {
  const { stops, rest, gap, landingDepth, build } = input;
  const params = { ...input.car, location };
  const draw = drawElevator(params, seed);
  const wall: number = build?.wall ?? params.wall;
  const leaves: readonly string[] = ["leftDoor", "rightDoor"];
  const doors: IAutoMovieEnvironmentModelSource = createElevatorLandingDoors(params, draw);
  const plate: IAutoMovieEnvironmentModelSource = createElevatorCallPlate(params, draw);
  const share = shareModels();
  return {
    type: "carrier",
    way: {
      direction: { x: 0, y: 1, z: 0 },
      before: build?.pit ?? params.wall,
      after: build?.overhead ?? params.wall,
    },
    cars: [
      {
        id: "cab",
        model: createElevatorLiftCar(params, draw),
        runs: "entrance",
        rest: rest.stop,
        open: rest.doors === "open",
        joints: leaves,
      },
    ],
    casing: {
      clearance: gap,
      wall,
      finish: build?.shaft ?? { color: "#9aa1a8", metallic: 0, roughness: 0.8 },
    },
    stops: Object.entries(stops).map(
      ([id, stop]): IAutoMovieEnvironmentCarrierStop => ({
        id,
        at: typeof stop === "number"
          ? stop
          : stop.anchor === undefined
            ? stop.height
            : stop.anchor,
        site: "entrance",
        gap,
        landing: {
          depth: landingDepth,
          thickness: build?.slab ?? params.wall,
          finish: build?.landing ?? { color: "#5d6166", metallic: 0, roughness: 0.8 },
        },
        doors: {
          fill: { type: "model", model: share(doors), aperture: "entrance", joints: leaves },
          wall,
        },
        fittings: [
          {
            id: "call",
            model: share(plate),
            site: "call",
            y: { dimension: "callHeight" },
          },
        ],
      }),
    ),
  };
}
