import { CAR_RECIPE_BELT } from "./CAR_RECIPE_BELT";
import { CAR_RECIPE_DOOR_AXLE } from "./CAR_RECIPE_DOOR_AXLE";
import { CAR_RECIPE_DOOR_SPAN } from "./CAR_RECIPE_DOOR_SPAN";
import { CAR_RECIPE_FLOOR } from "./CAR_RECIPE_FLOOR";
import { CAR_RECIPE_OVERHANG } from "./CAR_RECIPE_OVERHANG";
import { CAR_RECIPE_REAR_DOOR } from "./CAR_RECIPE_REAR_DOOR";
import { CAR_RECIPE_REAR_PANEL } from "./CAR_RECIPE_REAR_PANEL";
import { CAR_RECIPE_ROCKER } from "./CAR_RECIPE_ROCKER";
import type { CAR_SHELL_DIMENSIONS } from "./CAR_SHELL_DIMENSIONS";
import type { ICarDraw } from "./ICarDraw";
import type { ICarShell } from "./ICarShell";

/** Locate the doors without preparing seats, pedals or wheel geometry. */
export function layoutCarShell(
  kind: ICarDraw["kind"],
  d: Pick<ICarDraw["d"], typeof CAR_SHELL_DIMENSIONS[number]>,
): ICarShell {
  const wheelbase: number = d.wheelbase!;
  // A model whose front overhang was read stands on it; any other takes the measured sedan's share of its overhangs.
  const front: number =
    d.frontOverhang === undefined
      ? wheelbase / 2 + (d.length! - wheelbase) * CAR_RECIPE_OVERHANG
      : wheelbase / 2 + d.frontOverhang;
  const rear: number = front - d.length!;
  const floor: number = kind === "van" ? d.sideStep! : CAR_RECIPE_FLOOR;

  // The front hinge follows the axle. The van's partition replaces its
  // middle pillar and the loading length determines its cargo face.
  const door: number = wheelbase / 2 - CAR_RECIPE_DOOR_AXLE;
  // Both commercial bodies specify the clear floor length inside the rear panel.
  const inside: number = rear + CAR_RECIPE_REAR_PANEL;
  const pillar: number =
    kind === "van" ? inside + d.loadLength! : door - CAR_RECIPE_DOOR_SPAN;
  const back: number =
    kind === "van"
      ? inside
      : kind === "pickup"
        ? inside + d.bedLength!
        : door - CAR_RECIPE_REAR_DOOR;
  // The belt line from the rocker's lower edge and the windows' top above it, as the measured sedan has them; a pickup's belt is its bed's rail.
  const belt: number =
    kind === "pickup"
      ? d.bedFloor! + d.bedDepth!
      : CAR_RECIPE_ROCKER + CAR_RECIPE_BELT;
  return { half: d.width! / 2, front, rear, floor, door, pillar, back, belt };
}
