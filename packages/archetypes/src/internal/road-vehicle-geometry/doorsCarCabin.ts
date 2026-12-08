import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeCar } from "../../vehicles/AutoMovieArchetypeCar";
import { UP } from "../world-axes/UP";
import { CAR_DOOR_PAINT } from "./CAR_DOOR_PAINT";
import type { ICarBodyLayout } from "./ICarBodyLayout";
import { addCarCabinDoor } from "./addCarCabinDoor";
import { bulkheadCarBody } from "./bulkheadCarBody";

/**
 * The doors: the front pair; the rear pair on a sedan, a hatchback and a
 * pickup; a van's sliding door on its kerb side. Each hinged door has its
 * handle and the opening behind it, and each side window slides down into its
 * door with an opening that grows above it.
 *
 * @param builder The car under construction.
 * @param l The layout.
 */
export function doorsCarCabin(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeCar.Affordance,
    AutoMovieArchetypeCar.Dimension
  >,
  l: ICarBodyLayout,
): void {
  addCarCabinDoor(builder, l, "driver", l.side, l.door, l.pillar, true);
  addCarCabinDoor(builder, l, "passenger", -l.side, l.door, l.pillar, true);
  if (l.kind !== "van") {
    addCarCabinDoor(builder, l, "rearLeft", 1, l.pillar, l.back, false);
    addCarCabinDoor(builder, l, "rearRight", -1, l.pillar, l.back, false);
    return;
  }
  const kerb: number = -l.side;
  const width: number = l.d.sideDoorWidth!;
  const height: number = l.d.sideDoorHeight!;
  const start: number = bulkheadCarBody(l);
  const middle: number = start - width / 2;
  const x: number = kerb * l.half;
  builder.box(
    "door-sliding",
    AutoMovieEngineVector3.create(0.04, height, width),
    AutoMovieEngineVector3.create(x, l.floor + height / 2, middle),
    {
      color: CAR_DOOR_PAINT,
    },
  );
  builder.affordance({
    id: "slidingDoor",
    kind: "slider",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(x, l.floor + height / 2, middle),
      AutoMovieEngineVector3.create(kerb, 0, 0),
      AutoMovieEngineVector3.create(0, 0, -1),
    ),
    extent: null,
    grip: "hook",
    travel: width,
    parts: ["door-sliding"],
  });
  builder.affordance({
    id: "slidingAperture",
    kind: "aperture",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(x, l.floor, middle),
      UP,
      AutoMovieEngineVector3.create(0, 0, -kerb),
    ),
    extent: null,
    width,
    height,
  });
}
