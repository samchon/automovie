import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeAccessHardware } from "../../models/architecture/interior/AutoMovieArchetypeAccessHardware";
import { boxPart } from "../device-parts/boxPart";
import { placeAt } from "../device-parts/placeAt";
import { roundPart } from "../device-parts/roundPart";
import { mul } from "../hobby-geometry/hobbyGeometry";

type Dimension = AutoMovieArchetypeAccessHardware.Dimension;

/** A wall doorbell facing `+Z`, its mount face at Z zero. */
export function declareDoorbell(
  params: AutoMovieArchetypeAccessHardware.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeAccessHardware.Affordance,
  Dimension
> {
  const plateWidth = { dimension: "plateWidth" } as const;
  const plateHeight = { dimension: "plateHeight" } as const;
  const plateDepth = { dimension: "plateDepth" } as const;
  const buttonDiameter = { dimension: "buttonDiameter" } as const;
  const buttonDepth = { dimension: "buttonDepth" } as const;
  const travel = { dimension: "travel" } as const;
  const mass = { dimension: "mass" } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "doorbell",
    name: "doorbell",
    draw,
    parts: [
      boxPart("plate", plateWidth, plateHeight, plateDepth, "#d8d5cc"),
      roundPart("buttonCap", mul(0.5, buttonDiameter), buttonDepth, "#8a8f96"),
    ],
    connections: [
      placeAt("plate", { z: mul(0.5, plateDepth) }),
      placeAt("buttonCap", { z: plateDepth }, { y: "min" }, { x: 90 }),
    ],
    joints: [
      {
        id: "button",
        kind: "button",
        at: {
          part: "buttonCap",
          align: { y: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        travel,
        carries: ["buttonCap"],
        rides: null,
      },
    ],
    sites: [
      {
        id: "mountPlane",
        kind: "surface",
        direction: "normal",
        at: {
          part: "plate",
          align: { z: "min" },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: plateWidth,
        depth: plateHeight,
      },
    ],
    physics: { mass, material: "plastic" },
  };
}
