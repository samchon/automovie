import type { IAutoMovieModelJoint } from "@automovie/interface";

import type { AutoMovieArchetypeElevator } from "../../architecture/building/AutoMovieArchetypeElevator";
import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { IBoxRow } from "../vehicle-structures/IBoxRow";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { ELEVATOR_LEAF } from "./ELEVATOR_LEAF";
import { declareElevatorCab } from "./declareElevatorCab";
import { declareElevatorCall } from "./declareElevatorCall";
import { drawElevator } from "./drawElevator";

/** A passenger lift's car at a landing, with a centre-opening door. */
export function createElevatorArchetype(
  params: AutoMovieArchetypeElevator.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeElevator.Affordance,
  AutoMovieArchetypeElevator.Dimension
> {
  const dimensions = drawElevator(params, seed);
  if (!dimensions.success) return dimensions;
  const { car, doorway } = dimensions.value.choices;
  const d = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeElevator.Dimension, number>
  >;
  const half: number = d.door / 2;
  const cab = declareElevatorCab(d);
  // Midway across the +X return: no source places it.
  const call = declareElevatorCall({
    part: "return-left",
    align: { y: "min", z: "max" },
    offset: { y: d.callHeight },
  });
  const sides = [
    ["left", 1, "min"],
    ["right", -1, "max"],
  ] as const;
  return AutoMovieArchetype.compile({
    id: params.id,
    name: `lift car ${car} mm, door ${doorway} mm`,
    dimensions: dimensions.value,
    ...declareBoxes([
      ...cab.rows,
      ...sides.map(
        ([side, , inner]): IBoxRow => ({
          id: `${side}Door-leaf`,
          size: [half, d.doorHeight, ELEVATOR_LEAF],
          on: { part: null },
          by: { x: inner, y: "min", z: "min" },
          color: "#c3c8cd",
        }),
      ),
      call.row,
    ]),
    joints: [
      ...sides.map(
        ([
          side,
          sign,
        ]): IAutoMovieModelJoint<AutoMovieArchetypeElevator.Affordance> => ({
          id: `${side}Door`,
          kind: "slider",
          at: {
            part: `${side}Door-leaf`,
            align: { z: "max" },
            facing: {
              out: { x: 0, y: 0, z: 1 },
              along: { x: sign, y: 0, z: 0 },
            },
          },
          carries: [`${side}Door-leaf`],
          rides: null,
          travel: half,
        }),
      ),
      call.joint,
    ],
    sites: cab.sites,
    physics: { mass: d.mass, material: "composite", acoustic: "metal" },
  });
}
