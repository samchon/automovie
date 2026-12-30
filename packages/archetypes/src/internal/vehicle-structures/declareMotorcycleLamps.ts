import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeMotorcycle } from "../../models/vehicles/land/AutoMovieArchetypeMotorcycle";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { scaled } from "../authored-measures/scaled";
import type { IBoxRow } from "./IBoxRow";
import { UPRIGHT } from "./UPRIGHT";
import { VEHICLE_LENSES } from "./VEHICLE_LENSES";

/**
 * The head lamp ahead of the handlebar, or on the shield of a machine that has one, the
 * tail lamp behind the seat, and an indicator at either side of both.
 *
 * @param shielded Whether the machine has a front shield.
 * @param color The colour of the shell about the head lamp.
 * @param lamps The lamps' sizes and places.
 * @returns The boxes, and which of them turn with the handlebar.
 */
export function declareMotorcycleLamps(shielded: boolean, color: string, lamps: AutoMovieArchetypeMotorcycle.ILamps): {
  readonly boxes: readonly Box[];
  readonly steered: readonly string[];
} {
  const sides = [
    ["left", "max", "min"],
    ["right", "min", "max"],
  ] as const;
  const indicator = (end: "front" | "rear", part: string): Box[] =>
    sides.map(([side, outer, inner]) => ({
      id: `indicator-${end}-${side}`,
      size: lamps.indicator,
      on: { part, align: { x: outer } },
      by: { x: inner },
      material: VEHICLE_LENSES[side],
      density: MATERIAL_DENSITIES.abs,
    }));
  const boxes: readonly Box[] = [
    {
      id: "headlamp-shell",
      size: lamps.shell,
      on: shielded
        ? {
            part: "shield",
            align: { y: "max", z: "max" },
            offset: { y: scaled<Dimension>(-1, lamps.underShield) },
            ...UPRIGHT,
          }
        : {
            part: "handlebar",
            offset: {
              y: scaled<Dimension>(-1, lamps.underBar),
              z: scaled(0.5, { dimension: "gripDiameter" } as const),
            },
            ...UPRIGHT,
          },
      by: { z: "min" },
      color,
      density: MATERIAL_DENSITIES.abs,
    },
    {
      id: "headlamp",
      size: lamps.head,
      on: { part: "headlamp-shell", align: { z: "max" } },
      by: { z: "min" },
      material: VEHICLE_LENSES.head,
      density: MATERIAL_DENSITIES.abs,
    },
    ...indicator("front", "headlamp-shell"),
    {
      id: "tail-lamp",
      size: lamps.tail,
      on: { part: "seat", align: { z: "min" } },
      by: { z: "max" },
      material: VEHICLE_LENSES.tail,
      density: MATERIAL_DENSITIES.abs,
    },
    ...indicator("rear", "tail-lamp"),
  ];
  return {
    boxes,
    steered: shielded
      ? []
      : [
          "headlamp-shell",
          "headlamp",
          "indicator-front-left",
          "indicator-front-right",
        ],
  };
}
type Dimension = AutoMovieArchetypeMotorcycle.Dimension;

type Box = IAutoMovieModelDeclaration.IBind<IBoxRow, Dimension>;
