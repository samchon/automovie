import { CAR_RECIPE_PARTITION } from "./CAR_RECIPE_PARTITION";
import type { ICarDoorStation } from "./ICarDoorStation";
import type { ICarDraw } from "./ICarDraw";
import type { ICarShell } from "./ICarShell";

/** The cab partition replaces the last row's rear jamb on commercial bodies. */
export function carDoorStation(
  shell: ICarShell,
  kind: ICarDraw["kind"],
  side: number,
  role: ICarDoorStation["role"],
): ICarDoorStation | undefined {
  if (role === "driver" || role === "passenger")
    return {
      role,
      sign: role === "driver" ? side : -side,
      hinge: shell.door,
      end: kind === "van" ? shell.pillar + CAR_RECIPE_PARTITION : shell.pillar,
      pillar: kind !== "van",
    };
  if (kind === "van") return undefined;
  return {
    role,
    sign: role === "rearLeft" ? 1 : -1,
    hinge: shell.pillar,
    end: kind === "pickup" ? shell.back + CAR_RECIPE_PARTITION : shell.back,
    pillar: false,
  };
}
