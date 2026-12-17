import { AutoMovieCoreVector3 } from "@automovie/core";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeCar } from "../../vehicles/land/AutoMovieArchetypeCar";
import { UP } from "../world-axes/UP";
import { CAR_DOOR_PAINT } from "./CAR_DOOR_PAINT";
import { CAR_RECIPE_HUB_PROJECTION } from "./CAR_RECIPE_HUB_PROJECTION";
import { CAR_RECIPE_VAN_WALL } from "./CAR_RECIPE_VAN_WALL";
import type { CarEmission } from "./CarEmission";
import type { ICarBodyLayout } from "./ICarBodyLayout";
import { bulkheadCarBody } from "./bulkheadCarBody";
import { hingedCarDoors } from "./hingedCarDoors";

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
  l: Pick<ICarBodyLayout, "kind" | "d" | "half" | "back" | "rear" | "floor" | "belt" | "top" | "side" | "pillar" | "window" | "door" | "front">,
  emission: CarEmission = "both",
): void {
  hingedCarDoors(builder, l, emission);
  if (l.kind !== "van") return;
  const parts: typeof builder | undefined = emission === "contacts"
    ? undefined
    : builder;
  const kerb: number = -l.side;
  const width: number = l.d.sideDoorWidth!;
  const height: number = l.d.sideDoorHeight!;
  const start: number = bulkheadCarBody(l);
  const middle: number = start - width / 2;
  // A straight exterior track leaves an estimated 10 mm running clearance
  // past the rear hub. Its lower face carries the leaf over the full stroke.
  const panel: number = 0.04;
  const offset: number = CAR_RECIPE_HUB_PROJECTION + 0.01;
  const x: number = kerb * (l.half + offset + panel / 2);
  const head: number = l.floor + height;
  // The fixed returns reach the inner plane of the leaf. A straight slide
  // runs along the rear return without crossing it. Keep that return thin
  // enough to stay ahead of the rear tyre on the short-wheelbase body.
  const trim: number = 0.01;
  for (const [name, station] of [
    ["sliding-jamb-front", start + trim / 2],
    ["sliding-jamb-rear", start - width - trim / 2],
  ] as const)
    parts?.box(
      name,
      AutoMovieCoreVector3.create(offset, height, trim),
      AutoMovieCoreVector3.create(kerb * (l.half + offset / 2), l.floor + height / 2, station),
      { color: CAR_DOOR_PAINT },
    );
  parts?.box(
    "sliding-sill",
    AutoMovieCoreVector3.create(offset, panel, width),
    AutoMovieCoreVector3.create(
      kerb * (l.half + offset / 2),
      l.floor - panel / 2,
      middle,
    ),
    { color: CAR_DOOR_PAINT },
  );
  parts?.box(
    "sliding-header",
    AutoMovieCoreVector3.create(CAR_RECIPE_VAN_WALL, l.top - head, width),
    AutoMovieCoreVector3.create(
      kerb * (l.half - CAR_RECIPE_VAN_WALL / 2),
      (l.top + head) / 2,
      middle,
    ),
    { color: CAR_DOOR_PAINT },
  );
  parts?.box(
    "sliding-track",
    AutoMovieCoreVector3.create(offset + panel, panel, 2 * width),
    AutoMovieCoreVector3.create(
      kerb * (l.half + (offset + panel) / 2),
      head + panel / 2,
      start - width,
    ),
    { color: CAR_DOOR_PAINT },
  );
  parts?.box(
    "door-sliding",
    AutoMovieCoreVector3.create(panel, height, width),
    AutoMovieCoreVector3.create(x, l.floor + height / 2, middle),
    {
      color: CAR_DOOR_PAINT,
    },
  );
  if (emission === "parts") return;
  builder.affordance({
    id: "slidingDoor",
    kind: "slider",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieCoreVector3.create(x, l.floor + height / 2, middle),
      AutoMovieCoreVector3.create(kerb, 0, 0),
      AutoMovieCoreVector3.create(0, 0, -1),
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
      AutoMovieCoreVector3.create(kerb * l.half, l.floor, middle),
      UP,
      AutoMovieCoreVector3.create(0, 0, -kerb),
    ),
    extent: null,
    width,
    height,
  });
}
