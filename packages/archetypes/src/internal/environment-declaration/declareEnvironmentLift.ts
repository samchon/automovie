import type {
  IAutoMovieCompilerLocation,
  IAutoMovieEnvironmentCarrier,
  IAutoMovieEnvironmentCarrierStop,
  IAutoMovieEnvironmentModelSource,
} from "@automovie/interface";

import type { AutoMovieArchetypeEnvironment } from "../../environments/AutoMovieArchetypeEnvironment";
import type { AutoMovieArchetypeElevator } from "../../models/architecture/building/AutoMovieArchetypeElevator";
import { createElevatorCallPlate } from "../passenger-conveyance/createElevatorCallPlate";
import { createElevatorLandingDoors } from "../passenger-conveyance/createElevatorLandingDoors";
import { createElevatorLiftCar } from "../passenger-conveyance/createElevatorLiftCar";
import { drawElevator } from "../passenger-conveyance/drawElevator";
import { elevatorLeaves } from "../passenger-conveyance/elevatorLeaves";
import { rearElevatorLeaf } from "../passenger-conveyance/rearElevatorLeaf";
import { LIFT_FINISHES } from "./LIFT_FINISHES";
import { shareModels } from "./shareModels";

/**
 * A free-standing lift with the stock car: a carrier on an upright line with a shaft
 * around it. A car with a rear door is left at either end, as each stop says.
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
  const leaves = elevatorLeaves(params.leaves).map(({ id }) => id);
  const doors: Readonly<Record<"front" | "rear", IAutoMovieEnvironmentModelSource>> = {
    front: createElevatorLandingDoors(params, draw),
    rear: { ...createElevatorLandingDoors(params, draw, mirrored(params.leaves)), id: "rear-landing-doors" },
  };
  const sideOf = (stop: AutoMovieArchetypeEnvironment.ILiftStop | undefined): "front" | "rear" =>
    typeof stop === "object" ? stop.side ?? "front" : "front";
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
        joints: sideOf(stops[rest.stop]) === "rear" ? leaves.map(rearElevatorLeaf) : leaves,
      },
    ],
    casing: {
      clearance: gap,
      wall,
      finish: build?.shaft ?? LIFT_FINISHES.shaft,
    },
    stops: Object.entries(stops).map(
      ([id, stop]): IAutoMovieEnvironmentCarrierStop => ({
        id,
        at: typeof stop === "number"
          ? stop
          : stop.anchor === undefined
            ? stop.height
            : stop.anchor,
        site: sideOf(stop) === "rear" ? "rearEntrance" : "entrance",
        gap,
        landing: {
          depth: landingDepth,
          thickness: build?.slab ?? params.wall,
          finish: build?.landing ?? LIFT_FINISHES.landing,
        },
        doors: {
          fill: {
            type: "model",
            model: share(doors[sideOf(stop)]),
            aperture: "entrance",
            joints: elevatorLeaves(sideOf(stop) === "rear" ? mirrored(params.leaves) : params.leaves).map(({ id }) => id),
          },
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

/** The leaves of a door as one sees them from its other side. */
function mirrored(
  leaves: readonly AutoMovieArchetypeElevator.ILeaf[] | undefined,
): readonly AutoMovieArchetypeElevator.ILeaf[] | undefined {
  return leaves?.map(({ width, to }) => ({ width, to: to === "left" ? "right" as const : "left" as const })).reverse();
}
