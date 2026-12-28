import type { AutoMovieArchetypeElevator } from "../../models/architecture/building/AutoMovieArchetypeElevator";
import { createElevatorCallPlate } from "./createElevatorCallPlate";
import { createElevatorLandingDoors } from "./createElevatorLandingDoors";
import { createElevatorLiftCar } from "./createElevatorLiftCar";
import { drawElevator } from "./drawElevator";
import { elevatorLeaves } from "./elevatorLeaves";
import { rearElevatorLeaf } from "./rearElevatorLeaf";

/** The car, the landing doors and the call plate of one lift, all out of one draw. */
export function createElevatorLift(
  params: Omit<AutoMovieArchetypeElevator.IParams, "id" | "detail">,
  seed?: number,
): AutoMovieArchetypeElevator.ILift {
  const draw = drawElevator(params, seed);
  const leaves = elevatorLeaves(params.leaves).map(({ id }) => id);
  const behind = mirrored(params.leaves);
  return {
    car: createElevatorLiftCar(params, draw),
    entrances: {
      front: {
        site: "entrance",
        joints: leaves,
        doors: {
          type: "model",
          model: createElevatorLandingDoors(params, draw),
          aperture: "entrance",
          joints: leaves,
        },
      },
      ...(params.rear && {
        rear: {
          site: "rearEntrance",
          joints: leaves.map(rearElevatorLeaf),
          doors: {
            type: "model",
            model: {
              ...createElevatorLandingDoors(params, draw, behind),
              id: "rear-landing-doors",
            },
            aperture: "entrance",
            // Seen from the other side, the leaves stand the other way round.
            joints: elevatorLeaves(behind).map(({ id }) => id).reverse(),
          },
        },
      }),
    },
    call: {
      model: createElevatorCallPlate(params, draw),
      site: "call",
      y: { dimension: "callHeight" },
    },
  };
}

/** The leaves of a door as one sees them from its other side. */
function mirrored(
  leaves: readonly AutoMovieArchetypeElevator.ILeaf[] | undefined,
): readonly AutoMovieArchetypeElevator.ILeaf[] | undefined {
  return leaves?.map(({ width, to }) => ({ width, to: to === "left" ? "right" as const : "left" as const })).reverse();
}
