import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeCar } from "../../vehicles/land/AutoMovieArchetypeCar";
import { UP } from "../world-axes/UP";
import { CAR_BODY_PAINT } from "./CAR_BODY_PAINT";
import { CAR_BRIGHT_METAL } from "./CAR_BRIGHT_METAL";
import { CAR_DOOR_PAINT } from "./CAR_DOOR_PAINT";
import { CAR_DOOR_PARTS } from "./CAR_DOOR_PARTS";
import { CAR_GLASS_PAINT } from "./CAR_GLASS_PAINT";
import { CAR_RECIPE_HANDLE } from "./CAR_RECIPE_HANDLE";
import type { ICarBodyLayout } from "./ICarBodyLayout";

/**
 * Add one hinged door: its leaf, handle and middle pillar, its hinge, handle
 * and opening, and its sliding window with the window's opening.
 *
 * @param builder The car under construction.
 * @param l The layout.
 * @param role The door's name in its ids.
 * @param sign The side it is on, 1 for `+X`.
 * @param hinge The station of its front edge, where it is hinged.
 * @param end The station of its rear edge.
 * @param pillar Whether a middle pillar stands at its rear edge.
 */
export function addCarCabinDoor(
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
  const part: string = `door-${CAR_DOOR_PARTS[role]}`;
  const panel: number = 0.04;
  builder.box(
    part,
    AutoMovieCoreVector3.create(panel, l.belt - l.floor, hinge - end),
    AutoMovieCoreVector3.create(x, (l.belt + l.floor) / 2, (hinge + end) / 2),
    { color: CAR_DOOR_PAINT },
  );
  const handle: IAutoMovieVector3 = AutoMovieCoreVector3.create(
    x + sign * 0.03,
    l.belt - CAR_RECIPE_HANDLE.drop,
    end + CAR_RECIPE_HANDLE.aft,
  );
  builder.rod(
    `door-handle-${CAR_DOOR_PARTS[role]}`,
    0.01,
    AutoMovieCoreVector3.create(
      handle.x,
      handle.y,
      handle.z + CAR_RECIPE_HANDLE.length / 2,
    ),
    AutoMovieCoreVector3.create(
      handle.x,
      handle.y,
      handle.z - CAR_RECIPE_HANDLE.length / 2,
    ),
    { color: CAR_BRIGHT_METAL },
  );
  if (pillar)
    builder.rod(
      `pillar-mid-${CAR_DOOR_PARTS[role]}`,
      0.03,
      AutoMovieCoreVector3.create(sign * (l.half - 0.03), l.belt, end),
      AutoMovieCoreVector3.create(sign * (l.half - 0.03), l.top - 0.04, end),
      { color: CAR_BODY_PAINT },
    );
  builder.affordance({
    id: `${role}Door`,
    kind: "hinge",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieCoreVector3.create(x, (l.belt + l.floor) / 2, hinge),
      AutoMovieCoreVector3.create(0, -sign, 0),
      AutoMovieCoreVector3.create(0, 0, -1),
    ),
    extent: null,
    travel: l.d.doorSwing!,
    parts: [part, `door-handle-${CAR_DOOR_PARTS[role]}`],
  });
  builder.affordance({
    id: `${role}DoorHandle`,
    kind: "handle",
    symmetry: "none",
    frame: AutoMovieArchetypeFrame.facing(
      handle,
      AutoMovieCoreVector3.create(sign, 0, 0),
      AutoMovieCoreVector3.create(0, 0, 1),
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
      AutoMovieCoreVector3.create(x, l.floor, (hinge + end) / 2),
      UP,
      AutoMovieCoreVector3.create(0, 0, sign),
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
        AutoMovieCoreVector3.create(
          x - (sign * panel) / 2,
          l.floor,
          (hinge + end) / 2,
        ),
        UP,
        AutoMovieCoreVector3.create(0, 0, sign),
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
  const glass: string = `window-${CAR_DOOR_PARTS[role]}`;
  builder.box(
    glass,
    AutoMovieCoreVector3.create(0.01, height, length),
    AutoMovieCoreVector3.create(x, l.belt + height / 2, middle),
    { color: CAR_GLASS_PAINT, density: 0.5 },
  );
  builder.affordance({
    id: `${role}Window`,
    kind: "slider",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieCoreVector3.create(x, l.window, middle),
      AutoMovieCoreVector3.create(sign, 0, 0),
      AutoMovieCoreVector3.create(0, -1, 0),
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
      AutoMovieCoreVector3.create(x, l.window, middle),
      UP,
      AutoMovieCoreVector3.create(0, 0, sign),
    ),
    extent: null,
    width: length,
    height,
    rides: `${role}Window`,
  });
}
