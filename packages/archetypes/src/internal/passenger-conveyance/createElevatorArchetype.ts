import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeElevator } from "../../models/architecture/building/AutoMovieArchetypeElevator";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import type { IBoxRow } from "../vehicle-structures/IBoxRow";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { declareElevatorCab } from "./declareElevatorCab";
import { declareElevatorCall } from "./declareElevatorCall";
import { declareElevatorLeaves } from "./declareElevatorLeaves";
import { declareElevatorPanel } from "./declareElevatorPanel";
import { drawElevator } from "./drawElevator";

/** A passenger lift's car behind the wall of its landing, with a centre-opening door. */
export function createElevatorArchetype(
  params: AutoMovieArchetypeElevator.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeElevator.Affordance, Dimension> {
  const draw = drawElevator(params, seed);
  const cab = declareElevatorCab(params.wall);
  const leaves = declareElevatorLeaves(params.leaf, { side: "min", z: 0 });
  const boxes = declareBoxes<Dimension>([
    ...cab.rows,
    ...leaves.rows,
    ...declareLanding(params),
  ]);
  // Midway across the wall beside the door.
  const call = declareElevatorCall({
    part: "landing-left",
    align: { y: "min", z: "max" },
    offset: { y: quantity("callHeight") },
  });
  const panel = params.panel === undefined
    ? undefined
    : declareElevatorPanel(params.panel);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "elevator",
    name: "passenger lift",
    draw,
    parts: [...boxes.parts, ...call.parts, ...(panel?.parts ?? [])],
    connections: [
      ...boxes.connections,
      ...call.connections,
      ...(panel?.connections ?? []),
    ],
    joints: [...leaves.joints, { ...call.joint, id: "call" }],
    relations: [
      {
        type: "apart",
        things: ["leftDoor-leaf", "rightDoor-leaf"],
        from: [
          "return-left",
          "return-right",
          "header",
          "landing-left",
          "landing-right",
          "landing-head",
        ],
      },
      { type: "on", things: ["call-station"], of: "landing-left" },
    ],
    ...(panel === undefined ? {} : { repeats: panel.repeats }),
    sites: touching(cab.sites),
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "metal",
    },
  };
}

type Dimension = AutoMovieArchetypeElevator.Dimension;

/**
 * The landing's wall round the doorway, as wide and as high as the car, which the
 * leaves slide behind.
 */
function declareLanding(
  params: AutoMovieArchetypeElevator.IParams,
): IAutoMovieModelDeclaration.IBind<IBoxRow, Dimension>[] {
  const { wall, leaf } = params;
  const door = quantity<Dimension>("door");
  const height = quantity<Dimension>("height");
  const doorHeight = quantity<Dimension>("doorHeight");
  const face = sum(leaf, quantity<Dimension>("leafGap"));
  const finish = { color: "#d9d5cc" };
  return [
    {
      id: "landing-head",
      size: [door, difference(height, doorHeight), wall],
      on: { part: null, offset: { y: doorHeight, z: face } },
      by: { y: "min", z: "min" },
      ...finish,
    },
    ...(
      [
        ["left", 1, "min"],
        ["right", -1, "max"],
      ] as const
    ).map((
      [side, sign, inner],
    ): IAutoMovieModelDeclaration.IBind<IBoxRow, Dimension> => ({
      id: `landing-${side}`,
      size: [sum(scaled(0.5, difference(quantity<Dimension>("width"), door)), wall), height, wall],
      on: { part: null, offset: { x: scaled<Dimension>(sign / 2, door), z: face } },
      by: { x: inner, y: "min", z: "min" },
      ...finish,
    })),
  ];
}
