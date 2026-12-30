import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeElevator } from "../../models/architecture/building/AutoMovieArchetypeElevator";
import { difference } from "../authored-measures/difference";
import { larger } from "../authored-measures/larger";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import type { IBoxRow } from "../vehicle-structures/IBoxRow";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { ELEVATOR_COLORS } from "./ELEVATOR_COLORS";
import { ELEVATOR_ROUGHNESS } from "./ELEVATOR_ROUGHNESS";
import { declareElevatorCab } from "./declareElevatorCab";
import { declareElevatorCall } from "./declareElevatorCall";
import { declareElevatorPanel } from "./declareElevatorPanel";
import { drawElevator } from "./drawElevator";
import { elevatorLeaves } from "./elevatorLeaves";

/** A passenger lift's car behind the wall of its landing. */
export function createElevatorArchetype(
  params: AutoMovieArchetypeElevator.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeElevator.Affordance, Dimension> {
  const draw = drawElevator(params, seed);
  const colors = { ...ELEVATOR_COLORS, ...params.colors };
  const cab = declareElevatorCab(params, colors);
  const boxes = declareBoxes<Dimension>([
    ...cab.rows,
    ...declareLanding(params, colors.landing),
  ]);
  // Midway across the wall beside the door.
  const call = declareElevatorCall(
    {
      part: "landing-left",
      align: { y: "min", z: "max" },
      offset: { y: quantity("callHeight") },
    },
    colors,
  );
  const panel = params.panel === undefined
    ? undefined
    : declareElevatorPanel(params.panel, colors);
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
    joints: [...cab.joints, { ...call.joint, id: "call" }],
    relations: [
      {
        type: "apart",
        things: elevatorLeaves(params.leaves).map(({ id }) => `${id}-leaf`),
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
  color: string,
): IAutoMovieModelDeclaration.IBind<IBoxRow, Dimension>[] {
  const { wall, leaf, leaves, aside = 0 } = params;
  const door = quantity<Dimension>("door");
  const height = quantity<Dimension>("height");
  const doorHeight = quantity<Dimension>("doorHeight");
  const layers = elevatorLeaves(leaves).reduce<IAutoMovieModelDeclaration.IExpression<Dimension>>(
    (count, { layer }) => larger<Dimension>(count, sum<Dimension>(layer, 1)),
    0,
  );
  const face = {
    operator: "*", left: layers, right: sum(leaf, quantity<Dimension>("leafGap")),
  } as const;
  return [
    {
      id: "landing-head",
      size: [door, difference(height, doorHeight), wall],
      on: { part: null, offset: { x: aside, y: doorHeight, z: face } },
      by: { y: "min", z: "min" },
      color,
      roughness: ELEVATOR_ROUGHNESS.landing,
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
      size: [sum(scaled(0.5, difference(quantity<Dimension>("width"), door)), difference<Dimension>(wall, scaled<Dimension>(sign, aside))), height, wall],
      on: { part: null, offset: { x: sum(scaled<Dimension>(scaled<never>(sign, 0.5), door), aside), z: face } },
      by: { x: inner, y: "min", z: "min" },
      color,
      roughness: ELEVATOR_ROUGHNESS.landing,
    })),
  ];
}
