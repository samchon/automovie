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
import type { CarEmission } from "./CarEmission";
import type { ICarBodyLayout } from "./ICarBodyLayout";
import { carDoorHandle } from "./carDoorHandle";
import { carDoorHinge } from "./carDoorHinge";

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
  l: Pick<ICarBodyLayout, "half" | "belt" | "floor" | "top" | "window" | "d">,
  role: "driver" | "passenger" | "rearLeft" | "rearRight",
  sign: number,
  hinge: number,
  end: number,
  pillar: boolean,
  emission: CarEmission = "both",
): void {
  const parts: typeof builder | undefined = emission === "contacts"
    ? undefined
    : builder;
  const contacts: typeof builder | undefined = emission === "parts"
    ? undefined
    : builder;
  const x: number = sign * l.half;
  const part: string = `door-${CAR_DOOR_PARTS[role]}`;
  const panel: number = 0.04;
  const y: number = (l.belt + l.floor) / 2;
  parts?.box(
    part,
    AutoMovieCoreVector3.create(panel, l.belt - l.floor, hinge - end),
    AutoMovieCoreVector3.create(x, y, (hinge + end) / 2),
    { color: CAR_DOOR_PAINT },
  );
  const grip: ReturnType<typeof carDoorHandle> = carDoorHandle(
    role,
    sign,
    x,
    l.belt,
    end,
  );
  const handle: IAutoMovieVector3 = grip.frame.translation;
  parts?.rod(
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
    parts?.rod(
      `pillar-mid-${CAR_DOOR_PARTS[role]}`,
      0.03,
      AutoMovieCoreVector3.create(sign * (l.half - 0.03), l.belt, end),
      AutoMovieCoreVector3.create(sign * (l.half - 0.03), l.top - 0.04, end),
      { color: CAR_BODY_PAINT },
    );
  contacts?.affordance(carDoorHinge(role, sign, x, y, hinge, l.d.doorSwing!));
  contacts?.affordance(grip);
  contacts?.affordance({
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
    contacts?.affordance({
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
  parts?.box(
    glass,
    AutoMovieCoreVector3.create(0.01, height, length),
    AutoMovieCoreVector3.create(x, l.belt + height / 2, middle),
    { color: CAR_GLASS_PAINT, density: 0.5 },
  );
  contacts?.affordance({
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
  contacts?.affordance({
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
