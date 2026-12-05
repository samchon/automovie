import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeCar } from "../../vehicles/AutoMovieArchetypeCar";
import type { ICarBodyLayout } from "./ICarBodyLayout";
import { bulkheadCarBody } from "./bulkheadCarBody";
import { CAR_RECIPE_HANDLE } from "./CAR_RECIPE_HANDLE";

import { CAR_CABIN_METAL } from "./CAR_CABIN_METAL";

/*
 * A car's cabin: its doors with their windows and openings, its seats with
 * their reclining backs, and the driver's controls, all placed on `CarBody`'s
 * layout.
 */
/**
 * The doors: the front pair; the rear pair on a sedan, a hatchback and a
 * pickup; a van's sliding door on its kerb side. Each hinged door has its
 * handle and the opening behind it, and each side window slides down into its
 * door with an opening that grows above it.
 * Parameter builder: The car under construction.
 * Parameter l: The layout.
 */
export function doorsCarCabin(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeCar.Affordance,
    AutoMovieArchetypeCar.Dimension
  >,
  l: ICarBodyLayout,
): void {
  door(builder, l, "driver", l.side, l.door, l.pillar, true);
  door(builder, l, "passenger", -l.side, l.door, l.pillar, true);
  if (l.kind !== "van") {
    door(builder, l, "rearLeft", 1, l.pillar, l.back, false);
    door(builder, l, "rearRight", -1, l.pillar, l.back, false);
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
      color: DOOR,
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
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.create(0, 0, -kerb),
    ),
    extent: null,
    width,
    height,
  });
}

/**
 * A door's colour.
 */
const DOOR: string = "#355c7a";

/**
 * Glass's colour.
 */
const GLASS: string = "#a9c4d6";

/**
 * The body's colour.
 */
const BODY: string = "#3f6c8f";

/**
 * Add one hinged door: its leaf, handle and middle pillar, its hinge, handle
 * and opening, and its sliding window with the window's opening.
 * Parameter builder: The car under construction.
 * Parameter l: The layout.
 * Parameter role: The door's name in its ids.
 * Parameter sign: The side it is on, 1 for `+X`.
 * Parameter hinge: The station of its front edge, where it is hinged.
 * Parameter end: The station of its rear edge.
 * Parameter pillar: Whether a middle pillar stands at its rear edge.
 */
function door(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeCar.Affordance,
    AutoMovieArchetypeCar.Dimension
  >,
  l: ICarBodyLayout,
  role: "driver" | "passenger" | "rearLeft" | "rearRight",
  sign: number,
  hinge: number,
  end: number,
  pillar: boolean,
): void {
  const x: number = sign * l.half;
  const part: string = `door-${PART[role]}`;
  const panel: number = 0.04;
  builder.box(
    part,
    AutoMovieEngineVector3.create(panel, l.belt - l.floor, hinge - end),
    AutoMovieEngineVector3.create(x, (l.belt + l.floor) / 2, (hinge + end) / 2),
    { color: DOOR },
  );
  const handle: IAutoMovieVector3 = AutoMovieEngineVector3.create(
    x + sign * 0.03,
    l.belt - CAR_RECIPE_HANDLE.drop,
    end + CAR_RECIPE_HANDLE.aft,
  );
  builder.rod(
    `door-handle-${PART[role]}`,
    0.01,
    AutoMovieEngineVector3.create(
      handle.x,
      handle.y,
      handle.z + CAR_RECIPE_HANDLE.length / 2,
    ),
    AutoMovieEngineVector3.create(
      handle.x,
      handle.y,
      handle.z - CAR_RECIPE_HANDLE.length / 2,
    ),
    { color: CAR_CABIN_METAL },
  );
  if (pillar)
    builder.rod(
      `pillar-mid-${PART[role]}`,
      0.03,
      AutoMovieEngineVector3.create(sign * (l.half - 0.03), l.belt, end),
      AutoMovieEngineVector3.create(sign * (l.half - 0.03), l.top - 0.04, end),
      { color: BODY },
    );
  builder.affordance({
    id: `${role}Door`,
    kind: "hinge",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(x, (l.belt + l.floor) / 2, hinge),
      AutoMovieEngineVector3.create(0, -sign, 0),
      AutoMovieEngineVector3.create(0, 0, -1),
    ),
    extent: null,
    travel: l.d.doorSwing!,
    parts: [part, `door-handle-${PART[role]}`],
  });
  builder.affordance({
    id: `${role}DoorHandle`,
    kind: "handle",
    symmetry: "none",
    frame: AutoMovieArchetypeFrame.facing(
      handle,
      AutoMovieEngineVector3.create(sign, 0, 0),
      AutoMovieEngineVector3.create(0, 0, 1),
    ),
    extent: null,
    grip: "hook",
    aperture: 0.02,
    length: CAR_RECIPE_HANDLE.length,
    rides: `${role}Door`,
  });
  builder.affordance({
    id: `${role}Aperture`,
    kind: "aperture",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(x, l.floor, (hinge + end) / 2),
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.create(0, 0, sign),
    ),
    extent: null,
    width: hinge - end,
    height: l.window - l.floor,
  });
  if (role === "rearLeft" || role === "rearRight")
    builder.affordance({
      id: `${role}Sill`,
      kind: "surface",
      materialPart: "floor",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(
          x - (sign * panel) / 2,
          l.floor,
          (hinge + end) / 2,
        ),
        AutoMovieEngineVector3.create(0, 1, 0),
        AutoMovieEngineVector3.create(0, 0, sign),
      ),
      extent: null,
      width: hinge - end,
      depth: panel,
    });

  // The window between the door's edges, sliding down into the door.
  const forward: number = hinge - 0.03;
  const length: number = forward - (end + 0.03);
  const height: number = l.window - l.belt;
  const middle: number = (forward + end + 0.03) / 2;
  const glass: string = `window-${PART[role]}`;
  builder.box(
    glass,
    AutoMovieEngineVector3.create(0.01, height, length),
    AutoMovieEngineVector3.create(x, l.belt + height / 2, middle),
    { color: GLASS, density: 0.5 },
  );
  builder.affordance({
    id: `${role}Window`,
    kind: "slider",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(x, l.window, middle),
      AutoMovieEngineVector3.create(sign, 0, 0),
      AutoMovieEngineVector3.create(0, -1, 0),
    ),
    extent: null,
    travel: height,
    parts: [glass],
    rides: `${role}Door`,
  });
  builder.affordance({
    id: `${role}WindowOpening`,
    kind: "aperture",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(x, l.window, middle),
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.create(0, 0, sign),
    ),
    extent: null,
    width: length,
    height,
    rides: `${role}Window`,
  });
}

/**
 * Each door's name in part ids, as the front doors' were before the rear doors
 * came.
 */
const PART: Readonly<
  Record<"driver" | "passenger" | "rearLeft" | "rearRight", string>
> = {
  driver: "driver",
  passenger: "passenger",
  rearLeft: "rear-left",
  rearRight: "rear-right",
};
