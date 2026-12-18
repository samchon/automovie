import type { IAutoMovieModelSite } from "@automovie/interface";

import { HANDGUN_ACTIONS_ESTIMATES } from "../stage-mechanisms/HANDGUN_ACTIONS_ESTIMATES";
import { sumDrawnSizes } from "./sumDrawnSizes";

/**
 * The line of aim over a handgun's part `barrel` and the barrel's muzzle.
 *
 * @param radius From the rear sight to the front sight.
 * @param behind The rear sight's distance behind the breech.
 * @param mouth A muzzle-loader's muzzle is a socket.
 */
export function declareHandgunSights(
  radius: number,
  behind: number,
  mouth: "socket" | "surface",
): readonly IAutoMovieModelSite<"sight" | "frontSight" | "muzzle">[] {
  const breech = {
    part: "barrel",
    align: { y: "min" },
    axes: "model",
    facing: { out: { x: 0, y: 1, z: 0 } },
  } as const;
  const y: number = HANDGUN_ACTIONS_ESTIMATES.sight;
  return [
    {
      id: "sight",
      kind: "surface",
      at: { ...breech, offset: { y, z: -behind } },
    },
    {
      id: "frontSight",
      kind: "surface",
      at: {
        ...breech,
        offset: { y, z: sumDrawnSizes(-behind, [1, radius]) },
      },
    },
    {
      id: "muzzle",
      kind: mouth,
      direction: "along",
      at: {
        part: "barrel",
        align: { y: "max" },
        axes: "model",
        facing: { out: { x: 0, y: 0, z: 1 } },
      },
    },
  ];
}
