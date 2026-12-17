import { AutoMovieCoreVector3 } from "@automovie/core";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeCar } from "../../vehicles/land/AutoMovieArchetypeCar";
import { UP } from "../world-axes/UP";
import { CAR_BODY_PAINT } from "./CAR_BODY_PAINT";
import { CAR_RECIPE_HANDLE } from "./CAR_RECIPE_HANDLE";
import { CAR_RECIPE_PARTITION } from "./CAR_RECIPE_PARTITION";
import { CAR_RECIPE_REAR_PANEL } from "./CAR_RECIPE_REAR_PANEL";
import { CAR_RECIPE_TAILGATE } from "./CAR_RECIPE_TAILGATE";
import type { CarEmission } from "./CarEmission";
import type { ICarBodyLayout } from "./ICarBodyLayout";

/**
 * A pickup's bed behind its cab: the floor at the lift-in height, the sides
 * and front, the tailgate on a hinge at its foot with a grip at its top edge,
 * and the `bed` surface.
 */
export function bedCarRear(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeCar.Affordance,
    AutoMovieArchetypeCar.Dimension
  >,
  l: Pick<ICarBodyLayout, "d" | "back" | "rear" | "floor" | "belt" | "top">,
  emission: CarEmission = "both",
): void {
  const parts: typeof builder | undefined = emission === "contacts"
    ? undefined
    : builder;
  const inner: number = l.d.bedWidth!;
  const floor: number = l.d.bedFloor!;
  const length: number = l.d.bedLength!;
  const pivot: number = l.rear + CAR_RECIPE_REAR_PANEL;
  const middle: number = (l.back + pivot) / 2;
  const rail: number = l.belt;
  parts?.box(
    "cab-back",
    AutoMovieCoreVector3.create(
      l.d.width!,
      l.top - l.floor,
      CAR_RECIPE_PARTITION,
    ),
    AutoMovieCoreVector3.create(
      0,
      (l.top + l.floor) / 2,
      l.back + CAR_RECIPE_PARTITION / 2,
    ),
    { color: CAR_BODY_PAINT },
  );
  parts?.box(
    "bed-floor",
    AutoMovieCoreVector3.create(inner, 0.06, length),
    AutoMovieCoreVector3.create(0, floor - 0.03, middle),
    {
      color: CAR_BODY_PAINT,
    },
  );
  for (const [name, x] of [
    ["bed-left", (inner + l.d.width!) / 4],
    ["bed-right", -(inner + l.d.width!) / 4],
  ] as const)
    parts?.box(
      name,
      AutoMovieCoreVector3.create(
        (l.d.width! - inner) / 2,
        rail - floor + 0.06,
        l.back - l.rear,
      ),
      AutoMovieCoreVector3.create(x, (rail + floor - 0.06) / 2, (l.back + l.rear) / 2),
      { color: CAR_BODY_PAINT },
    );
  parts?.box(
    "tailgate",
    AutoMovieCoreVector3.create(inner, rail - floor, CAR_RECIPE_REAR_PANEL),
    AutoMovieCoreVector3.create(0, (rail + floor) / 2, (l.rear + pivot) / 2),
    { color: CAR_BODY_PAINT },
  );

  if (emission === "parts") return;
  // Rotate about the inner bottom edge. The entire panel stays aft of
  // the floor and its inner face becomes flush with the floor at 90 degrees.
  builder.affordance({
    id: "tailgate",
    kind: "hinge",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieCoreVector3.create(0, floor, pivot),
      AutoMovieCoreVector3.create(-1, 0, 0),
      UP,
    ),
    extent: null,
    travel: CAR_RECIPE_TAILGATE,
    parts: ["tailgate"],
  });
  // The opener stands behind the car and hooks the tailgate's top edge at its middle on the outer face; the grip rides the hinge.
  builder.affordance({
    id: "tailgateGrip",
    kind: "handle",
    symmetry: "none",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieCoreVector3.create(0, rail, l.rear),
      AutoMovieCoreVector3.create(0, 0, -1),
      AutoMovieCoreVector3.create(1, 0, 0),
    ),
    extent: null,
    grip: "hook",
    aperture: CAR_RECIPE_REAR_PANEL,
    length: CAR_RECIPE_HANDLE.length,
    rides: "tailgate",
  });
  builder.affordance({
    id: "bed",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieCoreVector3.create(0, floor, middle),
    ),
    extent: null,
    width: inner,
    depth: length,
  });
}
